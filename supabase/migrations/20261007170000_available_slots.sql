-- Task 1.5 (#18): which times are free, decided by the database (D-30). The site only shows what this returns,
-- and book_appointment() (1.6) checks the same rules again before saving.
--
-- A time is free when, for a doctor who does the service:
--   * the clinic is active, the service is visible and offered at this clinic,
--   * the date is between today and max_days_ahead, and the time is at least min_notice_hours from now,
--   * the doctor works then: weekly hours at this clinic (D-25), or a visit day for visiting doctors (D-28),
--   * the whole service (duration_min) fits inside that shift,
--   * no closed time covers it (whole clinic or both, this doctor or everyone, D-29),
--   * the doctor has no active appointment overlapping it, at either clinic (D-31).
-- Wall-clock times are Asia/Hebron (D-18), so 09:00 stays 09:00 across the summer-time change.

create function public.get_available_slots(
  p_clinic_id uuid,
  p_service_id uuid,
  p_date date,
  p_doctor_id uuid default null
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
        and a.status in ('requested', 'proposed', 'confirmed', 'arrived')
        and tstzrange(a.starts_at, a.ends_at) && tstzrange(c.starts_at, c.ends_at)
    )
  order by c.starts_at, c.name;
$$;

-- Days in a range that still have at least one free time (the calendar in /book). At most 62 days per call.
create function public.get_open_days(
  p_clinic_id uuid,
  p_service_id uuid,
  p_from date,
  p_to date,
  p_doctor_id uuid default null
) returns setof date
language sql stable security definer set search_path = '' as $$
  select d::date
  from generate_series(p_from, least(p_to, p_from + 61), interval '1 day') as d
  where exists (select 1 from public.get_available_slots(p_clinic_id, p_service_id, d::date, p_doctor_id))
  order by 1;
$$;

-- Anyone may ask for free times: the answer has no patient data, only times and the doctor's name.
grant execute on function public.get_available_slots(uuid, uuid, date, uuid) to anon, authenticated, service_role;
grant execute on function public.get_open_days(uuid, uuid, date, date, uuid) to anon, authenticated, service_role;
