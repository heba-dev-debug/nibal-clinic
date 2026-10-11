-- The clinic's answer (2026-10-11): a patient can cancel up to one hour before the appointment, not 24.
-- The doctor can still change it from the dashboard (Settings → booking).
alter table public.clinic_settings alter column cancel_before_hours set default 1;
update public.clinic_settings set cancel_before_hours = 1 where cancel_before_hours = 24;
