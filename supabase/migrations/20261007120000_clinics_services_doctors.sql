-- Task 1.1 (#14): the clinic, its two locations, services and doctors.
-- Decisions: D-16 (names as jsonb ar/en), D-17 (prices optional, hidden by default), D-20 (visiting doctors),
-- D-25 (two clinics). Every table has RLS on from day one; the public can only read what is visible (1.9 adds staff).

-- One row of clinic-wide settings.
create table public.clinic_settings (
  id boolean primary key default true check (id),
  name text not null,
  phones text[] not null default '{}',
  whatsapp text not null default '',
  hero_title text not null default '',
  hero_subtitle text not null default '',
  min_notice_hours integer not null default 2 check (min_notice_hours >= 0),
  max_days_ahead integer not null default 30 check (max_days_ahead between 1 and 365),
  cancel_before_hours integer not null default 24 check (cancel_before_hours >= 0),
  slot_step_minutes integer not null default 30 check (slot_step_minutes in (10, 15, 20, 30, 60)),
  proposal_hold_hours integer not null default 24 check (proposal_hold_hours between 1 and 168),
  updated_at timestamptz not null default now()
);

-- The two locations (D-25).
create table public.clinics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  area text not null,
  address text,
  map_url text,
  phone text check (phone is null or phone ~ '^\+[0-9]{8,15}$'),   -- D-15: always with the country code
  sort integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Services: the doctor adds and edits them from the dashboard (D-17).
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name jsonb not null check (name ? 'ar'),                            -- { "ar": "...", "en": "..." } (D-16)
  category text not null,
  icon text,                                                          -- lucide icon name
  short_description text not null default '',
  description text not null default '',
  duration_min integer not null check (duration_min between 5 and 480),
  price_from numeric(10, 2) check (price_from is null or price_from >= 0),
  show_price boolean not null default false,                          -- "السعر بعد الكشف" unless shown
  sort integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- Which service is offered at which clinic.
create table public.clinic_services (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (clinic_id, service_id)
);

-- Doctors: Dr. Nibal, and visiting doctors such as the orthodontist (D-20, D-28).
create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  title text not null default '',
  bio text not null default '',
  photo_url text,
  is_visiting boolean not null default false,   -- true: bookable only on doctor_sessions dates
  sort integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- Who performs which service.
create table public.doctor_services (
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (doctor_id, service_id)
);

create index clinic_services_service_idx on public.clinic_services (service_id);
create index doctor_services_service_idx on public.doctor_services (service_id);

-- ---------- RLS: the public reads only what is visible ----------
alter table public.clinic_settings enable row level security;
alter table public.clinics enable row level security;
alter table public.services enable row level security;
alter table public.clinic_services enable row level security;
alter table public.doctors enable row level security;
alter table public.doctor_services enable row level security;

create policy "public reads settings" on public.clinic_settings for select to anon, authenticated using (true);
create policy "public reads active clinics" on public.clinics for select to anon, authenticated using (is_active);
create policy "public reads visible services" on public.services for select to anon, authenticated using (is_visible);
create policy "public reads clinic services" on public.clinic_services for select to anon, authenticated using (true);
create policy "public reads visible doctors" on public.doctors for select to anon, authenticated using (is_visible);
create policy "public reads doctor services" on public.doctor_services for select to anon, authenticated using (true);
-- Writes: none yet. Staff policies come with the staff table (1.8, 1.9).
