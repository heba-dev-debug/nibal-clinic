-- Task 1.9 (#22): who sees and changes what, checked by the database itself (D-27), not only by hiding buttons.
-- Visitors: visible site content only. A signed-in patient: their own row and appointments. Staff: by permission.
-- The owner (Dr. Nibal) always has every permission. The server's secret key bypasses all of this (server only).

-- ---------- helpers for the policies ----------
-- security definer: they read staff even though staff itself is closed by RLS. search_path '' = no hijacking.

-- Is the signed-in user an active staff member?
create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and is_active);
$$;

-- Is the signed-in user the owner?
create function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and is_active and role = 'owner');
$$;

-- Does the signed-in user have permission p? ('appointments', 'patients', 'medical', 'finance', 'settings')
create function public.has_permission(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff
    where user_id = (select auth.uid()) and is_active and (role = 'owner' or p = any (permissions))
  );
$$;

-- ---------- table access for signed-in users; the policies below decide which rows ----------
grant insert, update, delete on
  public.clinic_settings, public.clinics, public.services, public.clinic_services,
  public.doctors, public.doctor_services, public.working_hours, public.doctor_sessions, public.gallery_items
to authenticated;
grant select, insert, update, delete on public.time_off, public.patients, public.appointments, public.staff to authenticated;
grant select, insert on public.appointment_events to authenticated;
grant usage on sequence public.appointment_number_seq to authenticated;

-- ---------- site content: `settings` manages it (and sees hidden rows too) ----------
create policy "settings manages clinic settings" on public.clinic_settings for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "settings manages clinics" on public.clinics for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "settings manages services" on public.services for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "settings manages clinic services" on public.clinic_services for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "settings manages doctors" on public.doctors for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "settings manages doctor services" on public.doctor_services for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "settings manages working hours" on public.working_hours for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "settings manages cases" on public.gallery_items for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));

-- Visit days and closed times: every staff member reads them (the calendar), `settings` changes them.
create policy "staff read visit days" on public.doctor_sessions for select to authenticated using (public.is_staff());
create policy "settings manages visit days" on public.doctor_sessions for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "staff read time off" on public.time_off for select to authenticated using (public.is_staff());
create policy "settings manages time off" on public.time_off for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));

-- ---------- patients ----------
-- Staff who handle appointments or patients see and add patients (a phone booking creates one, D-29).
create policy "staff read patients" on public.patients for select to authenticated
  using (public.has_permission('patients') or public.has_permission('appointments'));
create policy "staff add patients" on public.patients for insert to authenticated
  with check (public.has_permission('patients') or public.has_permission('appointments'));
create policy "staff edit patients" on public.patients for update to authenticated
  using (public.has_permission('patients') or public.has_permission('appointments'))
  with check (public.has_permission('patients') or public.has_permission('appointments'));
create policy "owner deletes patients" on public.patients for delete to authenticated using (public.is_owner());
-- A patient with an account sees their own row only (D-14).
create policy "patient reads own row" on public.patients for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- appointments ----------
create policy "staff read appointments" on public.appointments for select to authenticated
  using (public.has_permission('appointments'));
create policy "staff add appointments" on public.appointments for insert to authenticated
  with check (public.has_permission('appointments'));
create policy "staff change appointments" on public.appointments for update to authenticated
  using (public.has_permission('appointments')) with check (public.has_permission('appointments'));
-- Deleting (an appointment added by mistake, D-34) is the owner's; everyone else cancels with a reason.
create policy "owner deletes appointments" on public.appointments for delete to authenticated using (public.is_owner());
-- A patient sees their own appointments only. Booking and cancelling go through functions (1.6, 4.3), not here.
create policy "patient reads own appointments" on public.appointments for select to authenticated
  using (patient_id in (select id from public.patients where user_id = (select auth.uid())));

-- The history only grows: staff with `appointments` read it and add to it, nobody edits or removes it.
create policy "staff read history" on public.appointment_events for select to authenticated
  using (public.has_permission('appointments'));
create policy "staff add history" on public.appointment_events for insert to authenticated
  with check (public.has_permission('appointments'));

-- ---------- staff ----------
-- Everyone reads their own row (the dashboard needs it); only the owner adds, changes or removes staff.
create policy "staff read own row" on public.staff for select to authenticated using (user_id = (select auth.uid()));
create policy "owner manages staff" on public.staff for all to authenticated
  using (public.is_owner()) with check (public.is_owner());
