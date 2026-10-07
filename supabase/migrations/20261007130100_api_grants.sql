-- Who may touch which table through the Supabase API. This project doesn't grant table access by default:
-- after 1.1-1.4 went live, even the public clinics and services answered 401, and the secret key 403.
-- RLS then decides which rows each role sees; a grant alone opens nothing that RLS keeps closed.

-- Public site content: visitors and signed-in users read it (RLS: visible rows only).
grant select on
  public.clinic_settings, public.clinics, public.services, public.clinic_services,
  public.doctors, public.doctor_services, public.working_hours, public.doctor_sessions,
  public.gallery_items
to anon, authenticated;

-- Patients, appointments, time off and staff: no grant to anon or authenticated yet.
-- Booking goes through book_appointment() (1.6); signed-in patients and staff get theirs with RLS in 1.9.

-- The server's secret key (lib/supabase/admin.ts) works on every table, now and later. Never in the browser.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
