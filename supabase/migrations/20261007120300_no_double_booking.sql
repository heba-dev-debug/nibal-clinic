-- Task 1.4 (#17), D-31: the database itself refuses two active appointments for the same doctor at the same time,
-- even if two people press "إرسال" in the same second, and even across the two clinics (one doctor, two places).
-- A proposed time holds the slot too (D-10), so nobody else takes it while the patient decides.
alter table public.appointments add constraint appointments_no_overlap
  exclude using gist (doctor_id with =, tstzrange(starts_at, ends_at) with &&)
  where (status in ('requested', 'proposed', 'confirmed', 'arrived'));
