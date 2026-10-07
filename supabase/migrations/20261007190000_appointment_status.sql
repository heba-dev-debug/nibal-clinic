-- Task 1.7 (#20): the doctor's decisions on a request (D-10) and the patient's answer to a proposed time.
-- Every change goes through the allowed moves below (also for direct updates), and lands in appointment_events.

-- get_available_slots() learns to ignore one appointment, so moving 10:00 → 10:30 for an hour-long service
-- isn't blocked by the appointment's own current time. Same rules otherwise (1.5).
drop function public.get_available_slots(uuid, uuid, date, uuid);

create function public.get_available_slots(
  p_clinic_id uuid,
  p_service_id uuid,
  p_date date,
  p_doctor_id uuid default null,
  p_ignore_appointment_id uuid default null   -- moving an appointment: its own current time doesn't block
) returns table (starts_at timestamptz, ends_at timestamptz, doctor_id uuid, doctor_name text)
language sql stable security definer set search_path = '' as $$
  with settings as (
    select min_notice_hours, max_days_ahead, slot_step_minutes from public.clinic_settings limit 1
  ), service as (
    select s.id, s.duration_min
    from public.services s
    join public.clinic_services cs on cs.service_id = s.id and cs.clinic_id = p_clinic_id
    join public.clinics c on c.id = p_clinic_id and c.is_active
    where s.id = p_service_id and s.is_visible
  ), doctor as (
    select d.id, d.name, d.is_visiting
    from public.doctors d
    join public.doctor_services ds on ds.doctor_id = d.id and ds.service_id = p_service_id
    where d.is_visible and (p_doctor_id is null or d.id = p_doctor_id)
  ), shift as (
    -- weekly hours for resident doctors (0 = Sunday, same as extract(dow))
    select dr.id as doctor_id, dr.name, wh.starts, wh.ends
    from doctor dr
    join public.working_hours wh on wh.doctor_id = dr.id and wh.clinic_id = p_clinic_id
    where not dr.is_visiting and wh.weekday = extract(dow from p_date)
    union all
    -- dated visit days for visiting doctors
    select dr.id, dr.name, ds.starts, ds.ends
    from doctor dr
    join public.doctor_sessions ds on ds.doctor_id = dr.id and ds.clinic_id = p_clinic_id
    where dr.is_visiting and ds.date = p_date
  ), candidate as (
    -- local wall-clock times on that date, stepped by slot_step_minutes, then read as Hebron time
    select sh.doctor_id, sh.name,
           (t at time zone 'Asia/Hebron') as starts_at,
           ((t + make_interval(mins => sv.duration_min)) at time zone 'Asia/Hebron') as ends_at
    from shift sh
    cross join service sv
    cross join settings st
    cross join lateral generate_series(
      p_date + sh.starts,
      p_date + sh.ends - make_interval(mins => sv.duration_min),
      make_interval(mins => st.slot_step_minutes)
    ) as t
    where p_date between (now() at time zone 'Asia/Hebron')::date
                     and (now() at time zone 'Asia/Hebron')::date + st.max_days_ahead
  )
  select c.starts_at, c.ends_at, c.doctor_id, c.name
  from candidate c, settings st
  where c.starts_at >= now() + make_interval(hours => st.min_notice_hours)
    and not exists (
      select 1 from public.time_off o
      where (o.clinic_id is null or o.clinic_id = p_clinic_id)
        and (o.doctor_id is null or o.doctor_id = c.doctor_id)
        and tstzrange(o.starts_at, o.ends_at) && tstzrange(c.starts_at, c.ends_at)
    )
    and not exists (
      select 1 from public.appointments a
      where a.doctor_id = c.doctor_id
        and a.id is distinct from p_ignore_appointment_id
        and a.status in ('requested', 'proposed', 'confirmed', 'arrived')
        and tstzrange(a.starts_at, a.ends_at) && tstzrange(c.starts_at, c.ends_at)
    )
  order by c.starts_at, c.name;
$$;

grant execute on function public.get_available_slots(uuid, uuid, date, uuid, uuid) to anon, authenticated, service_role;

-- ---------- the allowed moves (D-10), enforced on every update, from any path ----------
--   requested → confirmed | proposed | rejected | cancelled
--   proposed  → confirmed | proposed | cancelled       (patient accepts / doctor proposes again / declined or expired)
--   confirmed → arrived | no_show | proposed | cancelled
--   arrived   → completed
--   rejected, cancelled, completed, no_show: final
create function public.appointment_status_allowed(p_from public.appointment_status, p_to public.appointment_status)
returns boolean language sql immutable set search_path = '' as $$
  select case p_from
    when 'requested' then p_to in ('confirmed', 'proposed', 'rejected', 'cancelled')
    when 'proposed'  then p_to in ('confirmed', 'proposed', 'cancelled')
    when 'confirmed' then p_to in ('arrived', 'no_show', 'proposed', 'cancelled')
    when 'arrived'   then p_to = 'completed'
    else false
  end;
$$;

create function public.guard_appointment_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status and not public.appointment_status_allowed(old.status, new.status) then
    raise exception 'appointment % can''t go from % to %', old.number, old.status, new.status using errcode = '23514';
  end if;
  return new;
end $$;

create trigger appointments_status_guard before update of status on public.appointments
  for each row execute function public.guard_appointment_status();

-- D-34: a deleted appointment leaves a line in the history (with its number) before it goes.
create function public.log_appointment_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.appointment_events (appointment_id, appointment_number, actor, action, from_status)
  values (null, old.number, (select auth.uid()), 'deleted', old.status);
  return old;
end $$;

create trigger appointments_log_delete before delete on public.appointments
  for each row execute function public.log_appointment_delete();

-- ---------- the doctor's decisions (dashboard, `appointments` permission) ----------
-- All return {"ok": true, ...} or {"ok": false, "error": <ActionErrorCode>}.

-- Accept, reject (optional reason), mark arrived / completed / no-show, or cancel (optional reason, D-34).
create function public.set_appointment_status(
  p_id uuid,
  p_status public.appointment_status,
  p_reason text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public.has_permission('appointments') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  select * into v_old from public.appointments where id = p_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;
  -- proposing a time needs the new time: propose_new_time()
  if p_status = 'proposed' or not public.appointment_status_allowed(v_old.status, p_status) then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;
  if v_reason is not null and char_length(v_reason) > 300 then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;

  update public.appointments set
    status = p_status,
    reject_reason = case when p_status = 'rejected' then v_reason else reject_reason end,
    cancel_reason = case when p_status = 'cancelled' then v_reason else cancel_reason end,
    cancelled_by  = case when p_status = 'cancelled' then 'clinic' else cancelled_by end,
    -- leaving 'proposed' drops the proposal and its link
    proposal_token_hash = null, proposal_expires_at = null, previous_starts_at = null
  where id = p_id;

  insert into public.appointment_events (appointment_id, appointment_number, actor, action, from_status, to_status, note)
  values (p_id, v_old.number, (select auth.uid()), 'status', v_old.status, p_status, v_reason);

  return jsonb_build_object('ok', true, 'id', p_id, 'status', p_status);
end $$;

-- Propose another time (D-10), even for a confirmed appointment. The new time must be free (same rules as
-- booking) and it's held until the patient answers or proposal_hold_hours pass. Returns the reply-link token once.
create function public.propose_new_time(
  p_id uuid,
  p_starts_at timestamptz,
  p_doctor_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments;
  v_slot record;
  v_token text;
  v_expires timestamptz;
begin
  if not public.has_permission('appointments') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  select * into v_old from public.appointments where id = p_id for update;
  if not found or not public.appointment_status_allowed(v_old.status, 'proposed') then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;

  select s.* into v_slot
  from public.get_available_slots(v_old.clinic_id, v_old.service_id, (p_starts_at at time zone 'Asia/Hebron')::date,
                                  coalesce(p_doctor_id, v_old.doctor_id), p_id) s
  where s.starts_at = p_starts_at
  limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'slot_taken');
  end if;

  v_token := left(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 48);
  v_expires := now() + make_interval(hours => (select proposal_hold_hours from public.clinic_settings limit 1));

  begin
    update public.appointments set
      status = 'proposed',
      previous_starts_at = coalesce(previous_starts_at, starts_at),   -- the time the patient first asked for
      starts_at = v_slot.starts_at,
      ends_at = v_slot.ends_at,
      doctor_id = v_slot.doctor_id,
      proposal_token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex'),
      proposal_expires_at = v_expires
    where id = p_id;
  exception when exclusion_violation then
    return jsonb_build_object('ok', false, 'error', 'slot_taken');
  end;

  insert into public.appointment_events (appointment_id, appointment_number, actor, action, from_status, to_status, note)
  values (p_id, v_old.number, (select auth.uid()), 'proposed', v_old.status, 'proposed', v_slot.starts_at::text);

  return jsonb_build_object('ok', true, 'id', p_id, 'starts_at', v_slot.starts_at, 'expires_at', v_expires,
                            'proposal_token', v_token);
end $$;

-- ---------- the patient's answer, from the link in the WhatsApp message (no account) ----------
-- A wrong, used or expired link all answer 'proposal_expired', so a link can't be probed.
create function public.respond_to_proposal(p_token text, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments;
begin
  select * into v_old from public.appointments
  where proposal_token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex') and status = 'proposed'
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'proposal_expired');
  end if;

  if v_old.proposal_expires_at <= now() then
    update public.appointments set status = 'cancelled', cancelled_by = 'clinic', cancel_reason = 'انتهت مهلة الرد على الوقت المقترح',
      proposal_token_hash = null, proposal_expires_at = null
    where id = v_old.id;
    insert into public.appointment_events (appointment_id, appointment_number, action, from_status, to_status, note)
    values (v_old.id, v_old.number, 'expired', 'proposed', 'cancelled', 'انتهت المهلة');
    return jsonb_build_object('ok', false, 'error', 'proposal_expired');
  end if;

  update public.appointments set
    status = case when p_accept then 'confirmed'::public.appointment_status else 'cancelled' end,
    cancelled_by = case when p_accept then null else 'patient' end,
    cancel_reason = case when p_accept then null else 'المريض ما ناسبه الوقت المقترح' end,
    previous_starts_at = null, proposal_token_hash = null, proposal_expires_at = null
  where id = v_old.id;

  insert into public.appointment_events (appointment_id, appointment_number, action, from_status, to_status)
  values (v_old.id, v_old.number, case when p_accept then 'proposal_accepted' else 'proposal_declined' end,
          'proposed', case when p_accept then 'confirmed'::public.appointment_status else 'cancelled' end);

  return jsonb_build_object('ok', true, 'state', case when p_accept then 'accepted' else 'declined' end);
end $$;

-- Proposals nobody answered in time free their time. pg_cron runs this every 15 minutes (task 3.8).
create function public.expire_proposals() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
begin
  with expired as (
    update public.appointments set status = 'cancelled', cancelled_by = 'clinic',
      cancel_reason = 'انتهت مهلة الرد على الوقت المقترح', proposal_token_hash = null, proposal_expires_at = null
    where status = 'proposed' and proposal_expires_at <= now()
    returning id, number
  ), logged as (
    insert into public.appointment_events (appointment_id, appointment_number, action, from_status, to_status, note)
    select id, number, 'expired', 'proposed', 'cancelled', 'انتهت المهلة' from expired
    returning 1
  )
  select count(*) into v_count from logged;
  return v_count;
end $$;

revoke execute on function public.set_appointment_status(uuid, public.appointment_status, text) from public, anon;
revoke execute on function public.propose_new_time(uuid, timestamptz, uuid) from public, anon;
revoke execute on function public.expire_proposals() from public, anon, authenticated;
revoke execute on function public.respond_to_proposal(text, boolean) from public;
grant execute on function public.set_appointment_status(uuid, public.appointment_status, text) to authenticated, service_role;
grant execute on function public.propose_new_time(uuid, timestamptz, uuid) to authenticated, service_role;
grant execute on function public.respond_to_proposal(text, boolean) to anon, authenticated, service_role;
grant execute on function public.expire_proposals() to service_role;
