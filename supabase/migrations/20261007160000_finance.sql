-- Task 1.15 (#74): the clinic's internal money (D-12): payments, expenses, what each patient still owes, and a
-- daily summary per clinic. No online payment. Only `finance` (and the owner) sees any of it (D-27).
-- Amounts are in shekels; times are timestamptz, days are counted in Asia/Hebron (D-18).

create type public.payment_method as enum ('cash', 'card', 'transfer', 'other');

-- So a payment can only be for a procedure of the same patient (composite foreign key below).
alter table public.procedures add constraint procedures_id_patient_key unique (id, patient_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete restrict,
  clinic_id uuid not null references public.clinics (id) on delete restrict,
  procedure_id uuid,                                            -- optional: a payment on account is fine
  amount numeric(10, 2) not null check (amount > 0),
  method public.payment_method not null default 'cash',
  paid_at timestamptz not null default now(),
  note text check (note is null or char_length(note) <= 300),
  received_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (procedure_id, patient_id) references public.procedures (id, patient_id) on delete restrict
);

-- The categories match the dashboard's list (components/admin/FinanceView.tsx).
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete restrict,
  category text not null check (category in ('إيجار', 'مواد', 'رواتب', 'أجهزة وصيانة', 'أخرى')),
  amount numeric(10, 2) not null check (amount > 0),
  spent_at timestamptz not null default now(),
  note text check (note is null or char_length(note) <= 300),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index payments_patient_idx on public.payments (patient_id, paid_at desc);
create index payments_clinic_day_idx on public.payments (clinic_id, paid_at);
create index expenses_clinic_day_idx on public.expenses (clinic_id, spent_at);

alter table public.payments enable row level security;
alter table public.expenses enable row level security;

grant select, insert, update, delete on public.payments, public.expenses to authenticated;

-- To record a payment, `finance` has to find the patient: basic data only (name, phone), read-only.
-- The medical file stays closed to them (1.14).
create policy "finance reads patients" on public.patients for select to authenticated using (public.has_permission('finance'));

-- `finance` records and corrects; only the owner deletes money records.
create policy "finance reads payments" on public.payments for select to authenticated using (public.has_permission('finance'));
create policy "finance adds payments" on public.payments for insert to authenticated with check (public.has_permission('finance'));
create policy "finance edits payments" on public.payments for update to authenticated
  using (public.has_permission('finance')) with check (public.has_permission('finance'));
create policy "owner deletes payments" on public.payments for delete to authenticated using (public.is_owner());

create policy "finance reads expenses" on public.expenses for select to authenticated using (public.has_permission('finance'));
create policy "finance adds expenses" on public.expenses for insert to authenticated with check (public.has_permission('finance'));
create policy "finance edits expenses" on public.expenses for update to authenticated
  using (public.has_permission('finance')) with check (public.has_permission('finance'));
create policy "owner deletes expenses" on public.expenses for delete to authenticated using (public.is_owner());

-- ---------- views for `finance` ----------
-- procedures is closed to everyone without `medical` (1.14). Finance needs the cost of each procedure, never the
-- diagnosis or notes. These views run as their owner (not the caller) to read procedures, so each one checks
-- has_permission() itself, and shows only billing columns. A caller without the permission gets no rows.

-- What each procedure costs: what it was, not why.
create view public.procedure_costs as
  select p.id, p.patient_id, p.service_id, p.description, p.cost, p.status, p.done_on
  from public.procedures p
  where public.has_permission('finance') or public.has_permission('medical');

-- What each patient still owes: done procedures minus payments. Planned work isn't owed yet.
create view public.patient_balances as
  with cost as (
    select patient_id, sum(cost) as total from public.procedures where status = 'done' group by patient_id
  ), paid as (
    select patient_id, sum(amount) as total from public.payments group by patient_id
  )
  select pt.id as patient_id, pt.full_name, pt.phone,
         coalesce(cost.total, 0)::numeric(12, 2) as total_cost,
         coalesce(paid.total, 0)::numeric(12, 2) as total_paid,
         (coalesce(cost.total, 0) - coalesce(paid.total, 0))::numeric(12, 2) as balance
  from public.patients pt
  left join cost on cost.patient_id = pt.id
  left join paid on paid.patient_id = pt.id
  where (cost.total is not null or paid.total is not null) and public.has_permission('finance');

-- Revenue and expenses per clinic per day (Hebron days). The dashboard sums a range for its summary.
create view public.finance_by_day as
  with money as (
    select clinic_id, (paid_at at time zone 'Asia/Hebron')::date as day, amount as revenue, 0::numeric as expenses
      from public.payments
    union all
    select clinic_id, (spent_at at time zone 'Asia/Hebron')::date, 0, amount
      from public.expenses
  )
  select clinic_id, day, sum(revenue)::numeric(12, 2) as revenue, sum(expenses)::numeric(12, 2) as expenses,
         (sum(revenue) - sum(expenses))::numeric(12, 2) as net
  from money
  where public.has_permission('finance')
  group by clinic_id, day;

revoke all on public.procedure_costs, public.patient_balances, public.finance_by_day from anon, public;
grant select on public.procedure_costs, public.patient_balances, public.finance_by_day to authenticated;
