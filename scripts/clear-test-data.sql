-- Task 7.1: clear test patients, appointments and money before launch.
-- Run in Supabase → SQL Editor (production). Take a backup first (7.4).
-- Keeps: clinics, working hours, services, doctors, settings, site content, gallery and staff accounts.
-- truncate skips the row triggers, so no "deleted" log rows are written for test data.

begin;

-- Before: how many rows each table has
select 'patients' as t, count(*) from public.patients
union all select 'appointments', count(*) from public.appointments
union all select 'appointment_events', count(*) from public.appointment_events
union all select 'visits', count(*) from public.visits
union all select 'procedures', count(*) from public.procedures
union all select 'medical_access_log', count(*) from public.medical_access_log
union all select 'payments', count(*) from public.payments
union all select 'expenses', count(*) from public.expenses;

-- Patients' sign-in accounts (never a staff account)
create temp table patient_users on commit drop as
  select user_id from public.patients
  where user_id is not null
    and user_id not in (select user_id from public.staff);

truncate public.payments, public.procedures, public.visits, public.medical_access_log,
  public.appointment_events, public.appointments, public.patients, public.expenses;

delete from auth.users where id in (select user_id from patient_users);

-- After: all zeros, and the staff accounts are still there
select 'patients' as t, count(*) from public.patients
union all select 'appointments', count(*) from public.appointments
union all select 'payments', count(*) from public.payments
union all select 'expenses', count(*) from public.expenses
union all select 'staff (kept)', count(*) from public.staff;

commit;
