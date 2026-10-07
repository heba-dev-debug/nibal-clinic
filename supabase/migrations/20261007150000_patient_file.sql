-- Task 1.14 (#73): the patient's medical file (D-13). Only staff with `medical` (and the owner) read or write it,
-- checked by RLS. Every edit is logged automatically; every view is logged by the dashboard (5.11) through
-- log_medical_view(). Costs for `finance` come through a view in 1.15, never the medical notes.

create type public.procedure_status as enum ('planned', 'done');

-- So a visit and a procedure can only point at rows of the same patient (composite foreign keys below).
alter table public.appointments add constraint appointments_id_patient_key unique (id, patient_id);

-- One visit = one examination: diagnosis, notes and the treatment plan.
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete restrict,
  appointment_id uuid unique,                                   -- optional: a visit without a booking is fine
  clinic_id uuid not null references public.clinics (id) on delete restrict,
  doctor_id uuid not null references public.doctors (id) on delete restrict,
  visit_date date not null default (now() at time zone 'Asia/Hebron')::date,   -- D-18
  diagnosis text,
  medical_notes text,
  treatment_plan text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, patient_id),
  foreign key (appointment_id, patient_id) references public.appointments (id, patient_id) on delete restrict
);

-- What was (or will be) done, tooth by tooth, and what it costs.
create table public.procedures (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete restrict,
  visit_id uuid,                                                -- empty while only planned
  service_id uuid references public.services (id) on delete set null,
  -- FDI tooth number: 11-48 adult, 51-85 child. Empty = several teeth or the whole mouth.
  tooth smallint check (tooth is null or (tooth / 10 between 1 and 8 and tooth % 10 between 1 and 8 and (tooth < 50 or tooth % 10 <= 5))),
  description text not null check (char_length(description) between 2 and 300),
  cost numeric(10, 2) not null default 0 check (cost >= 0),
  status public.procedure_status not null default 'planned',
  done_on date,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'done' or done_on is not null),
  foreign key (visit_id, patient_id) references public.visits (id, patient_id) on delete restrict
);

-- Who opened or changed which medical file, and when (D-13). Nobody edits or deletes it.
create table public.medical_access_log (
  id bigint generated always as identity primary key,
  staff_id uuid not null references public.staff (id) on delete restrict,   -- staff are switched off, not deleted
  patient_id uuid not null references public.patients (id) on delete restrict,
  action text not null check (action in ('view', 'edit')),
  at timestamptz not null default now()
);

create index visits_patient_idx on public.visits (patient_id, visit_date desc);
create index procedures_patient_idx on public.procedures (patient_id, created_at desc);
create index procedures_visit_idx on public.procedures (visit_id);
create index medical_access_log_patient_idx on public.medical_access_log (patient_id, at desc);

create trigger visits_touch before update on public.visits
  for each row execute function public.touch_updated_at();
create trigger procedures_touch before update on public.procedures
  for each row execute function public.touch_updated_at();

-- ---------- the log ----------
-- Every insert, change or delete on visits and procedures writes an 'edit' row for the signed-in staff member.
-- (The server's secret key has no signed-in user; those changes aren't staff edits and aren't logged.)
create function public.log_medical_edit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select id from public.staff where user_id = (select auth.uid()));
begin
  if me is not null then
    insert into public.medical_access_log (staff_id, patient_id, action)
    values (me, coalesce(new.patient_id, old.patient_id), 'edit');
  end if;
  return coalesce(new, old);
end $$;

create trigger visits_log after insert or update or delete on public.visits
  for each row execute function public.log_medical_edit();
create trigger procedures_log after insert or update or delete on public.procedures
  for each row execute function public.log_medical_edit();

-- The dashboard calls this when it opens the medical part of a file (5.11). Refused without `medical`.
create function public.log_medical_view(p_patient_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_permission('medical') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.medical_access_log (staff_id, patient_id, action)
  select id, p_patient_id, 'view' from public.staff where user_id = (select auth.uid());
end $$;

revoke execute on function public.log_medical_view(uuid) from public, anon;
grant execute on function public.log_medical_view(uuid) to authenticated;
revoke execute on function public.log_medical_edit() from public, anon, authenticated;

-- ---------- access ----------
alter table public.visits enable row level security;
alter table public.procedures enable row level security;
alter table public.medical_access_log enable row level security;

grant select, insert, update, delete on public.visits, public.procedures to authenticated;
grant select on public.medical_access_log to authenticated;

create policy "medical manages visits" on public.visits for all to authenticated
  using (public.has_permission('medical')) with check (public.has_permission('medical'));
create policy "medical manages procedures" on public.procedures for all to authenticated
  using (public.has_permission('medical')) with check (public.has_permission('medical'));
-- Only the owner reads who opened which file. Rows are added by the two functions above, never directly.
create policy "owner reads the medical log" on public.medical_access_log for select to authenticated
  using (public.is_owner());
