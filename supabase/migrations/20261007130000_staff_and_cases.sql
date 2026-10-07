-- Task 1.8 (#21): who works in the dashboard and what they may do (D-27), and "حالاتنا" before/after cases (D-19).
-- faqs waits: the home page dropped its FAQ section (7/10), asked on #84 whether we still need the table.

create type public.staff_role as enum ('owner', 'doctor', 'reception');

-- One row per dashboard login. The owner (Dr. Nibal) can do everything, whatever `permissions` says (D-27).
create table public.staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  role public.staff_role not null,
  -- reception usually gets {appointments, patients}: no medical notes, no money (D-27, D-12, D-13)
  permissions text[] not null default '{}'
    check (permissions <@ array['appointments', 'patients', 'medical', 'finance', 'settings']),
  doctor_id uuid references public.doctors (id) on delete set null,   -- this person's row in doctors, if they treat
  clinic_ids uuid[] not null default '{}',                             -- empty = both clinics (D-25)
  is_active boolean not null default true,                             -- off = can't sign in to the dashboard
  created_at timestamptz not null default now(),
  check (role <> 'doctor' or doctor_id is not null)
);

-- Only one owner: nobody can quietly give themselves full access by adding a second one.
create unique index staff_one_owner on public.staff (role) where role = 'owner';

-- Before and after cases (D-19). Not linked to a patient on purpose: no patient_id, no names.
create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  category text not null,                                              -- "تبييض"، "تقويم"…: the filter on /cases
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '',
  before_path text not null,                                           -- Supabase Storage paths (bucket "gallery", 5.23)
  after_path text not null,
  consent_confirmed boolean not null check (consent_confirmed),        -- the database refuses a case without consent
  consent_note text,                                                   -- where the written consent is kept
  is_visible boolean not null default true,
  sort integer not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index gallery_items_visible_idx on public.gallery_items (sort) where is_visible;

create trigger gallery_items_touch before update on public.gallery_items
  for each row execute function public.touch_updated_at();

alter table public.staff enable row level security;
alter table public.gallery_items enable row level security;

-- The public sees visible cases only. Staff rows stay closed: has_permission() and the staff policies come in 1.9.
create policy "public reads visible cases" on public.gallery_items for select to anon, authenticated using (is_visible);
