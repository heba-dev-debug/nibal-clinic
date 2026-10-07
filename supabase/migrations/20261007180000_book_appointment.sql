-- Task 1.6 (#19): the patient's booking request from the site, without an account (D-14).
-- The browser only shows free times; this function checks everything again before saving (D-30):
-- the same rules as get_available_slots() (1.5), and the no-overlap constraint (D-31) for two clicks in the same second.
-- Every booking is a request ('requested'); the doctor accepts, rejects or proposes another time (D-10).

-- D-32: how many upcoming bookings one phone number may hold, so nobody fills the calendar with fake requests.
alter table public.clinic_settings
  add column max_upcoming_per_phone integer not null default 3 check (max_upcoming_per_phone between 1 and 20);

-- Returns {"ok": true, "number", "starts_at", "clinic_name", "access_token"}
--      or {"ok": false, "error": <code>} with the codes of ActionErrorCode in lib/actions/types.ts.
-- access_token is the private link /a/<token> (D-33): returned once, only its sha256 is stored.
create function public.book_appointment(
  p_clinic_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_full_name text,
  p_phone text,
  p_note text default null,
  p_doctor_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_settings public.clinic_settings;
  v_name text := btrim(p_full_name);
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_date date := (p_starts_at at time zone 'Asia/Hebron')::date;
  v_slot record;
  v_patient_id uuid;
  v_token text;
  v_number bigint;
  v_clinic_name text;
begin
  select * into v_settings from public.clinic_settings limit 1;

  -- the form
  if v_name is null or char_length(v_name) not between 2 and 120 then
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;
  if p_phone is null or p_phone !~ '^\+[0-9]{8,15}$' then          -- D-15: always with the country code
    return jsonb_build_object('ok', false, 'error', 'invalid_phone');
  end if;
  if v_note is not null and char_length(v_note) > 200 then          -- D-13: a short note, no medical details
    return jsonb_build_object('ok', false, 'error', 'invalid_input');
  end if;

  -- the time: exactly one of the free times, as the site showed them
  if p_starts_at < now() + make_interval(hours => v_settings.min_notice_hours) then
    return jsonb_build_object('ok', false, 'error', 'too_soon');
  end if;
  if v_date > (now() at time zone 'Asia/Hebron')::date + v_settings.max_days_ahead then
    return jsonb_build_object('ok', false, 'error', 'too_far');
  end if;

  select s.* into v_slot
  from public.get_available_slots(p_clinic_id, p_service_id, v_date, p_doctor_id) s
  where s.starts_at = p_starts_at
  order by s.doctor_name
  limit 1;

  if not found then
    -- taken by someone else, or never a working time at all?
    if exists (
      select 1 from public.appointments a
      join public.doctor_services ds on ds.doctor_id = a.doctor_id and ds.service_id = p_service_id
      where a.status in ('requested', 'proposed', 'confirmed', 'arrived')
        and a.starts_at <= p_starts_at and a.ends_at > p_starts_at
        and (p_doctor_id is null or a.doctor_id = p_doctor_id)
    ) then
      return jsonb_build_object('ok', false, 'error', 'slot_taken');
    end if;
    return jsonb_build_object('ok', false, 'error', 'outside_hours');
  end if;

  -- the patient: one row per phone number (D-14). An existing name is never overwritten from the site.
  insert into public.patients (full_name, phone) values (v_name, p_phone)
  on conflict (phone) do nothing
  returning id into v_patient_id;
  if v_patient_id is null then
    select id into v_patient_id from public.patients where phone = p_phone;
  end if;

  if (select count(*) from public.appointments
      where patient_id = v_patient_id
        and status in ('requested', 'proposed', 'confirmed')
        and starts_at > now()) >= v_settings.max_upcoming_per_phone then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;

  -- 48 hex characters from two random UUIDs (about 180 random bits, unguessable); only the hash is kept
  v_token := left(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 48);

  begin
    insert into public.appointments
      (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status, source, patient_note, access_token_hash)
    values
      (v_patient_id, p_clinic_id, p_service_id, v_slot.doctor_id, v_slot.starts_at, v_slot.ends_at,
       'requested', 'web', v_note, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'))
    returning number into v_number;
  exception when exclusion_violation then
    -- someone booked the same doctor in the same second (D-31)
    return jsonb_build_object('ok', false, 'error', 'slot_taken');
  end;

  insert into public.appointment_events (appointment_id, appointment_number, actor, action, to_status)
  select id, v_number, (select auth.uid()), 'created', 'requested' from public.appointments where number = v_number;

  select name into v_clinic_name from public.clinics where id = p_clinic_id;
  return jsonb_build_object(
    'ok', true,
    'number', v_number,
    'starts_at', v_slot.starts_at,
    'clinic_name', v_clinic_name,
    'access_token', v_token
  );
end $$;

revoke execute on function public.book_appointment(uuid, uuid, timestamptz, text, text, text, uuid) from public;
grant execute on function public.book_appointment(uuid, uuid, timestamptz, text, text, text, uuid) to anon, authenticated, service_role;
