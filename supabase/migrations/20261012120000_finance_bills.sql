-- Money, second round (after the doctor's first look at it):
--   1. Monthly bills: fixed costs she adds once (rent, salaries, electricity…) come back every month as a bill
--      that is waiting, late (red) or paid. Paying one records the expense, so the totals stay right.
--   2. "إلها": money in from outside the patients (a refund from a lab…), counted with the income.
--   3. Who owes since when, and when the last WhatsApp reminder went (no reminding every day).
--   4. A signed-in patient sees their own balance and payments in "مواعيدي" (never anyone else's).
-- Only `finance` (and the owner) sees or changes any of this (D-12, D-27).

-- ---------- 2. expenses can be income too ----------
alter table public.expenses add column kind text not null default 'expense' check (kind in ('expense', 'income'));
alter table public.expenses drop constraint expenses_category_check;
alter table public.expenses add constraint expenses_category_check
  check (category in ('إيجار', 'مواد', 'رواتب', 'أجهزة وصيانة', 'فواتير', 'أخرى', 'دخل آخر'));

-- ---------- 1. monthly bills ----------
create table public.recurring_expenses (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 80),     -- "إيجار عيادة المغيّر"
  category text not null check (category in ('إيجار', 'مواد', 'رواتب', 'أجهزة وصيانة', 'فواتير', 'أخرى')),
  amount numeric(10, 2) not null check (amount > 0),
  due_day smallint not null default 1 check (due_day between 1 and 28),      -- 28 at most: every month has it
  is_active boolean not null default true,                                    -- off = no more bills from next month
  created_at timestamptz not null default now()
);

-- One row per fixed cost per month. Made by the dashboard (or the morning reminder) the first time a month is
-- opened. Paid = it has its expense row; the amount can be changed before paying (a higher electricity bill).
create table public.expense_bills (
  id uuid primary key default gen_random_uuid(),
  recurring_id uuid references public.recurring_expenses (id) on delete set null,
  clinic_id uuid not null references public.clinics (id) on delete restrict,
  month date not null check (extract(day from month) = 1),
  title text not null,
  category text not null,
  amount numeric(10, 2) not null check (amount > 0),
  due_date date not null,
  expense_id uuid unique references public.expenses (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (recurring_id, month)
);

create index expense_bills_month_idx on public.expense_bills (month, clinic_id);

alter table public.recurring_expenses enable row level security;
alter table public.expense_bills enable row level security;
grant select, insert, update, delete on public.recurring_expenses, public.expense_bills to authenticated;

create policy "finance manages recurring expenses" on public.recurring_expenses for all to authenticated
  using (public.has_permission('finance')) with check (public.has_permission('finance'));
create policy "finance manages bills" on public.expense_bills for all to authenticated
  using (public.has_permission('finance')) with check (public.has_permission('finance'));

-- Income from "إلها" counts with the patients' payments; everything else stays an expense.
create or replace view public.finance_by_day as
  with money as (
    select clinic_id, (paid_at at time zone 'Asia/Hebron')::date as day, amount as revenue, 0::numeric as expenses
      from public.payments
    union all
    select clinic_id, (spent_at at time zone 'Asia/Hebron')::date,
           case when kind = 'income' then amount else 0 end,
           case when kind = 'income' then 0 else amount end
      from public.expenses
  )
  select clinic_id, day, sum(revenue)::numeric(12, 2) as revenue, sum(expenses)::numeric(12, 2) as expenses,
         (sum(revenue) - sum(expenses))::numeric(12, 2) as net
  from money
  where public.has_permission('finance')
  group by clinic_id, day;

-- ---------- 3. who owes since when, and the last reminder ----------
alter table public.patients add column debt_reminded_at timestamptz;

-- The same view, with three more columns at the end: the last payment, the first done procedure, the last reminder.
create or replace view public.patient_balances as
  with cost as (
    select patient_id, sum(cost) as total, min(done_on) as first_done
    from public.procedures where status = 'done' group by patient_id
  ), paid as (
    select patient_id, sum(amount) as total, max(paid_at) as last_at from public.payments group by patient_id
  )
  select pt.id as patient_id, pt.full_name, pt.phone,
         coalesce(cost.total, 0)::numeric(12, 2) as total_cost,
         coalesce(paid.total, 0)::numeric(12, 2) as total_paid,
         (coalesce(cost.total, 0) - coalesce(paid.total, 0))::numeric(12, 2) as balance,
         paid.last_at as last_paid_at,
         cost.first_done as first_done_on,
         pt.debt_reminded_at
  from public.patients pt
  left join cost on cost.patient_id = pt.id
  left join paid on paid.patient_id = pt.id
  where (cost.total is not null or paid.total is not null) and public.has_permission('finance');

-- `finance` only reads patients (1.15), so marking a reminder goes through here.
create function public.mark_debt_reminded(p_patient_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_permission('finance') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.patients set debt_reminded_at = now() where id = p_patient_id;
end $$;

-- ---------- 4. the patient's own balance ("مواعيدي") ----------
-- Totals and the list of payments of the signed-in patient only. Nothing medical: no procedure names or notes.
create function public.get_my_balance() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as (select id from public.patients where user_id = (select auth.uid()))
  select case when (select id from me) is null then null else jsonb_build_object(
    'total_cost', coalesce((select sum(cost) from public.procedures where status = 'done' and patient_id = (select id from me)), 0),
    'total_paid', coalesce((select sum(amount) from public.payments where patient_id = (select id from me)), 0),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('paid_at', paid_at, 'amount', amount) order by paid_at desc)
                          from public.payments where patient_id = (select id from me)), '[]'::jsonb)
  ) end;
$$;

revoke execute on function public.mark_debt_reminded(uuid), public.get_my_balance() from public, anon;
grant execute on function public.mark_debt_reminded(uuid), public.get_my_balance() to authenticated, service_role;
