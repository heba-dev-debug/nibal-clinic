-- Task 1.3 (#16): patients, appointments and their history.
-- Decisions: D-10 (request → accept / reject / propose), D-13 (no medical data here), D-14 (no account needed),
-- D-15 (E.164 phones), D-26 (patient_notified_at), D-33 (private link), D-34 (cancel vs delete).

create type public.appointment_status as enum (
  'requested', 'proposed', 'confirmed', 'rejected', 'cancelled', 'arrived', 'completed', 'no_show'
);
create type public.appointment_source as enum ('web', 'phone', 'walk_in');

-- One row per phone number, with or without an account (D-14).
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null unique check (phone ~ '^\+[0-9]{8,15}$'),   -- D-15
  email text,
  birth_date date,
  general_notes text,                       -- non-medical (medical notes live in visits, 1.14)
  user_id uuid unique references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create sequence public.appointment_number_seq start 1001;

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  number bigint not null unique default nextval('public.appointment_number_seq'),
  patient_id uuid not null references public.patients (id) on delete restrict,
  clinic_id uuid not null references public.clinics (id) on delete restrict,
  service_id uuid not null references public.services (id) on delete restrict,
  doctor_id uuid not null references public.doctors (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'requested',
  source public.appointment_source not null default 'web',
  patient_note text check (patient_note is null or char_length(patient_note) <= 200),   -- D-13: short, optional
  admin_note text,
  reject_reason text,
  cancel_reason text,
  cancelled_by text check (cancelled_by in ('patient', 'clinic')),
  previous_starts_at timestamptz,           -- the time the patient asked for, while status = 'proposed'
  proposal_token_hash text,                 -- sha256 of the proposal link token (D-10)
  proposal_expires_at timestamptz,
  access_token_hash text unique,            -- sha256 of the private appointment link token (D-33)
  patient_notified_at timestamptz,          -- last WhatsApp message sent after a change (D-26)
  reminded_at timestamptz,                  -- tomorrow's reminder sent (5.19)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (status <> 'proposed' or (proposal_token_hash is not null and proposal_expires_at is not null))
);

create index appointments_starts_idx on public.appointments (starts_at);
create index appointments_clinic_day_idx on public.appointments (clinic_id, starts_at);
create index appointments_patient_idx on public.appointments (patient_id, starts_at desc);
create index appointments_open_requests_idx on public.appointments (status) where status in ('requested', 'proposed');

-- Who changed what and when (D-34: deletions are logged here before the row goes).
create table public.appointment_events (
  id bigint generated always as identity primary key,
  appointment_id uuid references public.appointments (id) on delete set null,
  appointment_number bigint not null,
  at timestamptz not null default now(),
  actor uuid references auth.users (id) on delete set null,   -- null = patient without an account, or the system
  action text not null,                                        -- 'created', 'status', 'rescheduled', 'deleted'…
  from_status public.appointment_status,
  to_status public.appointment_status,
  note text
);
create index appointment_events_appointment_idx on public.appointment_events (appointment_id, at);

-- updated_at on every change
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger appointments_touch before update on public.appointments
  for each row execute function public.touch_updated_at();

-- Patient data is private: RLS on, no public policies. Booking goes through book_appointment() (1.6),
-- patients see their own rows and staff see what their permissions allow (1.9).
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_events enable row level security;
