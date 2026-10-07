-- Task 1.2 (#15): when each clinic is open, days off, and visiting doctors' dates (D-25, D-28, D-29).
-- Times are local Asia/Hebron wall-clock times (D-18); the slot function turns them into timestamptz.

create extension if not exists btree_gist;

-- Weekly hours per clinic and doctor. weekday: 0 = Sunday … 6 = Saturday (same as JS getDay()).
create table public.working_hours (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  starts time not null,
  ends time not null,
  check (ends > starts),
  -- minutes since midnight, to stop overlapping shifts below
  span int4range generated always as (
    int4range((extract(hour from starts) * 60 + extract(minute from starts))::int,
              (extract(hour from ends) * 60 + extract(minute from ends))::int)
  ) stored,
  -- a doctor can't be in two clinics (or two shifts) at the same time on the same weekday
  exclude using gist (doctor_id with =, weekday with =, span with &&)
);

-- Visiting doctors come on specific dates, not every week (D-28).
create table public.doctor_sessions (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  date date not null,
  starts time not null,
  ends time not null,
  note text,
  check (ends > starts)
);

-- Closed times: a whole clinic or both (clinic_id null), a doctor or everyone (doctor_id null).
-- Full days or a few hours (D-29).
create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid references public.clinics (id) on delete cascade,
  doctor_id uuid references public.doctors (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index working_hours_clinic_idx on public.working_hours (clinic_id, weekday);
create index doctor_sessions_date_idx on public.doctor_sessions (date, clinic_id);
create index time_off_range_idx on public.time_off using gist (tstzrange(starts_at, ends_at));

alter table public.working_hours enable row level security;
alter table public.doctor_sessions enable row level security;
alter table public.time_off enable row level security;

-- The public sees opening hours and upcoming visit days (shown on the site). Time off stays private
-- (it can hold personal reasons); free times are computed by get_available_slots() (1.5, D-30).
create policy "public reads working hours" on public.working_hours for select to anon, authenticated using (true);
create policy "public reads upcoming visits" on public.doctor_sessions for select to anon, authenticated
  using (date >= (now() at time zone 'Asia/Hebron')::date);
