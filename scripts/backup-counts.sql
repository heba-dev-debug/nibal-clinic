-- Row count of every table a backup restores (task 7.4): our tables, the accounts and the gallery's file list.
-- Run with psql on production and on the restored copy; the two lists must be the same. Counts only, no patient data.
select format('select %L || '' '' || count(*) from %I.%I', table_schema || '.' || table_name, table_schema, table_name)
from information_schema.tables
where table_type = 'BASE TABLE'
  and (table_schema = 'public' or (table_schema, table_name) in (('auth', 'users'), ('storage', 'objects')))
order by table_schema, table_name
\gexec
