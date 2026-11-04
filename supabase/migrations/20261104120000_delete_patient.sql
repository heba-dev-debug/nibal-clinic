-- The owner can delete a patient completely from the patient's file: the file, appointments, visits, procedures,
-- payments and the medical-file access log. The tables keep "on delete restrict" so nothing goes by accident; this is
-- the one deliberate way, owner only, all or nothing (one transaction). Their history lines (appointment_events)
-- stay without the appointment, like any deleted appointment.
create function public.delete_patient(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;
  if not exists (select 1 from public.patients where id = p_id) then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;
  delete from public.payments where patient_id = p_id;
  delete from public.procedures where patient_id = p_id;
  delete from public.visits where patient_id = p_id;
  delete from public.appointments where patient_id = p_id;
  -- last: deleting the medical file above writes its own lines to this log
  delete from public.medical_access_log where patient_id = p_id;
  delete from public.patients where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.delete_patient(uuid) from public, anon;
grant execute on function public.delete_patient(uuid) to authenticated, service_role;
