-- "أقل مدة قبل الموعد" in days, the way the dashboard shows it (0 = same day, 1 = from tomorrow, 2 = …): with 1, a
-- patient booking at 9 at night can take 10 tomorrow morning. Before, 1 meant 24 hours, which hid tomorrow morning.
-- The setting is still stored in hours (the dashboard saves days × 24); under a day it stays an hour count (the
-- default 2 hours). Both places that check it now ask notice_ok(): the free times and the booking itself.

create or replace function public.notice_ok(p_starts_at timestamptz, p_min_notice_hours integer)
returns boolean language sql stable set search_path = '' as $$
  select p_starts_at > now() and case
    when p_min_notice_hours >= 24 then
      (p_starts_at at time zone 'Asia/Hebron')::date >= (now() at time zone 'Asia/Hebron')::date + p_min_notice_hours / 24
    else p_starts_at >= now() + make_interval(hours => p_min_notice_hours)
  end
$$;
grant execute on function public.notice_ok(timestamptz, integer) to anon, authenticated, service_role;

-- the same two functions as before, only the notice line changed
create or replace function public.get_available_slots(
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
  where public.notice_ok(c.starts_at, st.min_notice_hours)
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

create or replace function public.book_appointment(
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
  if not public.notice_ok(p_starts_at, v_settings.min_notice_hours) then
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
