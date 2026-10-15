-- The dashboard updates by itself when a booking request arrives or changes, without a refresh: the browser listens to
-- Supabase Realtime for changes on appointments. Realtime only sends a row to someone allowed to read it (the RLS
-- policies above), so patients never hear about other people's appointments.
-- Guarded: the local test database has no Realtime publication.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'appointments'
     ) then
    alter publication supabase_realtime add table public.appointments;
  end if;
end $$;
