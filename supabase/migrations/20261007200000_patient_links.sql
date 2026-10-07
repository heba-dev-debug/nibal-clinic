-- Tasks 3.8 (#75) and 3.9 (#101): what the patient opens from the WhatsApp message, without an account.
--   /book/proposal/<token>  the reply link of a proposed time (D-10)
--   /a/<token>              the private link of an appointment (D-33): see it, cancel it, answer a proposal
-- Only sha256 of each token is stored. The answers show this one appointment only: first name, no phone,
-- nothing medical.

-- ---------- 1.7 changes: a used or expired reply link is remembered, so the page can say so ----------
-- The hash now stays after the answer (and after expiry); a new proposal replaces it, and the doctor's own
-- decisions (set_appointment_status) still clear it. Answering also works with the private link (D-33).

create or replace function public.respond_to_proposal(p_token text, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hash text := encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
  v_old public.appointments;
begin
  select * into v_old from public.appointments
  where (proposal_token_hash = v_hash or access_token_hash = v_hash) and status = 'proposed'
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'proposal_expired');
  end if;

  if v_old.proposal_expires_at <= now() then
    update public.appointments set status = 'cancelled', cancelled_by = 'clinic', cancel_reason = 'انتهت مهلة الرد على الوقت المقترح'
    where id = v_old.id;
    insert into public.appointment_events (appointment_id, appointment_number, action, from_status, to_status, note)
    values (v_old.id, v_old.number, 'expired', 'proposed', 'cancelled', 'انتهت المهلة');
    return jsonb_build_object('ok', false, 'error', 'proposal_expired');
  end if;

  update public.appointments set
    status = case when p_accept then 'confirmed'::public.appointment_status else 'cancelled' end,
    cancelled_by = case when p_accept then null else 'patient' end,
    cancel_reason = case when p_accept then null else 'المريض ما ناسبه الوقت المقترح' end
  where id = v_old.id;

  insert into public.appointment_events (appointment_id, appointment_number, action, from_status, to_status)
  values (v_old.id, v_old.number, case when p_accept then 'proposal_accepted' else 'proposal_declined' end,
          'proposed', case when p_accept then 'confirmed'::public.appointment_status else 'cancelled' end);

  return jsonb_build_object('ok', true, 'state', case when p_accept then 'accepted' else 'declined' end);
end $$;

create or replace function public.expire_proposals() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
begin
  with expired as (
    update public.appointments set status = 'cancelled', cancelled_by = 'clinic',
      cancel_reason = 'انتهت مهلة الرد على الوقت المقترح'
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

-- ---------- 3.8: the proposal page ----------
-- null for a link that never existed. state: open | accepted | declined | expired.
create function public.get_proposal(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'appointment_number', a.number,
    'clinic_name', c.name,
    'service_name', s.name ->> 'ar',
    'requested_starts_at', coalesce(a.previous_starts_at, a.starts_at),
    'proposed_starts_at', a.starts_at,
    'expires_at', a.proposal_expires_at,
    'state', case
      when a.status = 'proposed' and a.proposal_expires_at > now() then 'open'
      when a.status = 'confirmed' then 'accepted'
      when a.status = 'cancelled' and a.cancelled_by = 'patient' then 'declined'
      else 'expired'
    end
  )
  from public.appointments a
  join public.clinics c on c.id = a.clinic_id
  join public.services s on s.id = a.service_id
  where a.proposal_token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;

-- ---------- 3.9: the private appointment link ----------
-- Works until a day after the appointment ends. Can the patient still cancel? Only an upcoming request,
-- proposal or confirmed appointment, and only before clinic_settings.cancel_before_hours.
create function public.get_appointment_by_token(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'number', a.number,
    'first_name', split_part(btrim(p.full_name), ' ', 1),
    'starts_at', a.starts_at,
    'clinic_name', c.name,
    'clinic_address', c.address,
    'map_url', c.map_url,
    'service_name', s.name ->> 'ar',
    'status', a.status,
    'cancel_reason', a.cancel_reason,
    'can_cancel', a.status in ('requested', 'proposed', 'confirmed')
                  and a.starts_at > now() + make_interval(hours => st.cancel_before_hours),
    'proposal', case when a.status = 'proposed' and a.proposal_expires_at > now()
                     then jsonb_build_object('requested_starts_at', a.previous_starts_at) end
  )
  from public.appointments a
  join public.patients p on p.id = a.patient_id
  join public.clinics c on c.id = a.clinic_id
  join public.services s on s.id = a.service_id
  cross join (select cancel_before_hours from public.clinic_settings limit 1) st
  where a.access_token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
    and a.ends_at > now() - interval '1 day';
$$;

-- {"ok": true} or {"ok": false, "error": "invalid_input" | "too_soon"} (too close to the appointment to cancel online)
create function public.cancel_by_token(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments;
  v_hours integer := (select cancel_before_hours from public.clinic_settings limit 1);
begin
  select * into v_old from public.appointments
  where access_token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
    and status in ('requested', 'proposed', 'confirmed')
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;
  if v_old.starts_at <= now() + make_interval(hours => v_hours) then
    return jsonb_build_object('ok', false, 'error', 'too_soon', 'hours', v_hours);
  end if;

  update public.appointments set status = 'cancelled', cancelled_by = 'patient', cancel_reason = 'ألغاه المريض من رابط الموعد'
  where id = v_old.id;
  insert into public.appointment_events (appointment_id, appointment_number, action, from_status, to_status, note)
  values (v_old.id, v_old.number, 'status', v_old.status, 'cancelled', 'من رابط الموعد');
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.get_proposal(text), public.get_appointment_by_token(text), public.cancel_by_token(text) from public;
grant execute on function public.get_proposal(text), public.get_appointment_by_token(text), public.cancel_by_token(text)
  to anon, authenticated, service_role;
