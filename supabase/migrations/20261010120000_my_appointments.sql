-- Task 4.3 (#45): "مواعيدي" for a signed-in patient. They read their own appointments through RLS already
-- ("patient reads own appointments", 1.9). These two functions let them change one, the same way the private link
-- does (cancel_by_token, respond_to_proposal), but by appointment id and their session instead of a token:
-- the database only keeps the hash of a link, so the account page has no token to send.
-- Both answer {"ok": true, …} or {"ok": false, "error": <ActionErrorCode>}, and refuse anyone else's appointment
-- with the same 'invalid_input' as a missing one, so ids can't be probed.

-- The signed-in patient's own appointment, locked for the change, or nothing.
create function public.my_appointment_for_update(p_id uuid) returns public.appointments
language sql volatile security definer set search_path = '' as $$
  select a.* from public.appointments a
  join public.patients p on p.id = a.patient_id
  where a.id = p_id and p.user_id = (select auth.uid())
  for update of a;
$$;

-- Cancel an upcoming request, proposal or confirmed appointment, up to cancel_before_hours before it.
create function public.cancel_my_appointment(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments := public.my_appointment_for_update(p_id);
  v_hours integer := (select cancel_before_hours from public.clinic_settings limit 1);
begin
  if v_old.id is null or v_old.status not in ('requested', 'proposed', 'confirmed') then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;
  if v_old.starts_at <= now() + make_interval(hours => v_hours) then
    return jsonb_build_object('ok', false, 'error', 'too_soon', 'hours', v_hours);
  end if;

  update public.appointments set status = 'cancelled', cancelled_by = 'patient', cancel_reason = 'ألغاه المريض من حسابه'
  where id = v_old.id;
  insert into public.appointment_events (appointment_id, appointment_number, actor, action, from_status, to_status, note)
  values (v_old.id, v_old.number, (select auth.uid()), 'status', v_old.status, 'cancelled', 'من حساب المريض');
  return jsonb_build_object('ok', true);
end $$;

-- Accept or decline the time the clinic proposed (D-10). An expired proposal frees its time, like the link does.
create function public.respond_to_my_proposal(p_id uuid, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.appointments := public.my_appointment_for_update(p_id);
begin
  if v_old.id is null or v_old.status <> 'proposed' then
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
    cancel_reason = case when p_accept then null else 'المريض ما ناسبه الوقت المقترح' end,
    previous_starts_at = case when p_accept then null else previous_starts_at end
  where id = v_old.id;

  insert into public.appointment_events (appointment_id, appointment_number, actor, action, from_status, to_status)
  values (v_old.id, v_old.number, (select auth.uid()), case when p_accept then 'proposal_accepted' else 'proposal_declined' end,
          'proposed', case when p_accept then 'confirmed'::public.appointment_status else 'cancelled' end);

  return jsonb_build_object('ok', true, 'state', case when p_accept then 'accepted' else 'declined' end);
end $$;

revoke execute on function public.my_appointment_for_update(uuid) from public, anon, authenticated;
revoke execute on function public.cancel_my_appointment(uuid), public.respond_to_my_proposal(uuid, boolean) from public, anon;
grant execute on function public.cancel_my_appointment(uuid), public.respond_to_my_proposal(uuid, boolean) to authenticated, service_role;
