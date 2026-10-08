-- Task 5.20 (#95): the doctor edits the home page texts and puts up a short announcement ("العيادة مغلقة الخميس"),
-- from the dashboard (D-29). The hero title and subtitle stay in clinic_settings; the rest of the texts live here.

-- One row: the home page texts that aren't in clinic_settings.
create table public.site_content (
  id boolean primary key default true check (id),
  hero_text text not null default '' check (char_length(hero_text) <= 400),
  about_title text not null default '' check (char_length(about_title) <= 120),
  about_text text not null default '' check (char_length(about_text) <= 1200),
  updated_at timestamptz not null default now()
);

create trigger site_content_touch before update on public.site_content
  for each row execute function public.touch_updated_at();

-- The texts of the current design, so the home page is never empty. Not patient data.
insert into public.site_content (hero_text, about_title, about_text) values (
  'عناية بأسنانك، واهتمام بكل تفصيل. لأن راحتك هي البداية لابتسامة تثق بها.',
  'أكثر من عناية بالأسنان، اهتمام بك أنت.',
  'نعرف أن زيارة طبيب الأسنان قد تحمل بعض القلق. لذلك نؤمن بأن العناية الجيدة تبدأ بالاستماع، وبأن كل ابتسامة تستحق وقتها واهتمامها.'
) on conflict (id) do nothing;

-- A line at the top of every page while it's current. No end = until the doctor removes it.
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(btrim(text)) between 2 and 200),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);

create index announcements_current_idx on public.announcements (starts_at desc);

alter table public.site_content enable row level security;
alter table public.announcements enable row level security;

grant select on public.site_content, public.announcements to anon, authenticated;
grant update on public.site_content to authenticated;
grant insert, update, delete on public.announcements to authenticated;

-- Visitors read the texts, and only the announcement that is showing now.
create policy "public reads site content" on public.site_content for select to anon, authenticated using (true);
create policy "public reads the current announcement" on public.announcements for select to anon, authenticated
  using (starts_at <= now() and (ends_at is null or ends_at > now()));

-- `settings` edits them (and sees past and future announcements too).
create policy "settings edits site content" on public.site_content for update to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
create policy "settings manages announcements" on public.announcements for all to authenticated
  using (public.has_permission('settings')) with check (public.has_permission('settings'));
