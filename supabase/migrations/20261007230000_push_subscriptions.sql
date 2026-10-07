-- Task 3.6 (D-26): new-request notifications on the doctor's phone (Web Push). One row per browser where she
-- pressed "فعّل الإشعارات". The server sends with the secret key when a patient books (anonymous), so sending
-- doesn't go through these policies; they only let each staff member manage their own devices.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://'),   -- the browser's push service address
  p256dh text not null,                                            -- the browser's public key (base64url)
  auth text not null,                                              -- the browser's auth secret (base64url)
  user_agent text check (user_agent is null or char_length(user_agent) <= 300),
  created_at timestamptz not null default now(),
  last_sent_at timestamptz
);

create index push_subscriptions_staff_idx on public.push_subscriptions (staff_id);

alter table public.push_subscriptions enable row level security;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- My own devices only: see, add (the same browser again replaces its row), and remove.
create policy "staff manage own devices" on public.push_subscriptions for all to authenticated
  using (staff_id in (select id from public.staff where user_id = (select auth.uid()) and is_active))
  with check (staff_id in (select id from public.staff where user_id = (select auth.uid()) and is_active));
