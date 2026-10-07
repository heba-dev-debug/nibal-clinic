// `npm run test:db` (task 1.13): runs every migration + seed.sql in an in-memory Postgres (PGlite) and checks the rules.
// No Docker and no Supabase project needed. Add a check here with every migration that adds a rule.
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const db = new PGlite({ extensions: { btree_gist } });

// What Supabase provides that plain Postgres doesn't: the API roles and auth.users.
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth; create table auth.users (id uuid primary key);
  set timezone = 'UTC';
`);

const dir = join(root, "supabase", "migrations");
for (const f of readdirSync(dir).sort()) {
  await db.exec(readFileSync(join(dir, f), "utf8"));
  console.log("migration ok:", f);
}
await db.exec(readFileSync(join(root, "supabase", "seed.sql"), "utf8"));
console.log("seed ok");

const one = async (sql) => (await db.query(sql)).rows[0];
const count = async (t) => (await one(`select count(*)::int as n from ${t}`)).n;
let pass = 0, fail = 0;
const expect = (name, ok) => {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
};
const rejects = async (name, sql) => {
  try { await db.exec(sql); expect(name + " (should be rejected)", false); }
  catch { expect(name, true); }
};

expect("2 clinics", (await count("public.clinics")) === 2);
expect("8 services, all prices hidden", (await count("public.services")) === 8 && (await count("public.services where show_price")) === 0);
expect("6 weekly shifts for Dr. Nibal", (await count("public.working_hours")) === 6);
expect("3 orthodontist visits", (await count("public.doctor_sessions")) === 3);
expect("orthodontics only by the orthodontist", (await one(`
  select count(*)::int n from public.doctor_services ds join public.services s on s.id = ds.service_id
  join public.doctors d on d.id = ds.doctor_id where s.slug = 'orthodontics' and d.slug <> 'orthodontist'`)).n === 0);
expect("Al-Mughayyir has no root canal", (await one(`
  select count(*)::int n from public.clinic_services cs join public.clinics c on c.id = cs.clinic_id
  join public.services s on s.id = cs.service_id where c.slug = 'al-mughayyir' and s.slug = 'root-canal'`)).n === 0);

await rejects("doctor in two clinics at the same time (Sat 10-12 at Al-Mughayyir)", `
  insert into public.working_hours (clinic_id, doctor_id, weekday, starts, ends)
  select c.id, d.id, 6, '10:00', '12:00' from public.clinics c, public.doctors d
  where c.slug = 'al-mughayyir' and d.slug = 'nibal-mahasneh'`);
await rejects("phone without country code", `insert into public.patients (full_name, phone) values ('تجربة', '0591234567')`);

await db.exec(`insert into public.patients (full_name, phone) values ('مريضة تجريبية', '+970591234567'), ('مريض ثاني', '+970591234568')`);
const base = `select p.id, c.id, s.id, d.id from public.patients p, public.clinics c, public.services s, public.doctors d
  where c.slug = 'deir-abu-daif' and s.slug = 'cleaning' and d.slug = 'nibal-mahasneh'`;
await db.exec(`insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at)
  ${base.replace("select p.id", "select p.id")} and p.phone = '+970591234567'
  `.replace("select p.id, c.id, s.id, d.id", "select p.id, c.id, s.id, d.id, '2030-01-05 08:00+00', '2030-01-05 08:30+00'"));
expect("first appointment saved, number starts at 1001", (await one(`select min(number)::int n from public.appointments`)).n === 1001);

await rejects("second appointment overlapping the same doctor", `insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at)
  select p.id, c.id, s.id, d.id, '2030-01-05 08:15+00', '2030-01-05 08:45+00' from public.patients p, public.clinics c, public.services s, public.doctors d
  where c.slug = 'al-mughayyir' and s.slug = 'cleaning' and d.slug = 'nibal-mahasneh' and p.phone = '+970591234568'`);

await db.exec(`insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status)
  select p.id, c.id, s.id, d.id, '2030-01-05 08:15+00', '2030-01-05 08:45+00', 'cancelled' from public.patients p, public.clinics c, public.services s, public.doctors d
  where c.slug = 'deir-abu-daif' and s.slug = 'cleaning' and d.slug = 'nibal-mahasneh' and p.phone = '+970591234568'`);
expect("a cancelled appointment doesn't block the time", (await count("public.appointments")) === 2);

await db.exec(`insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at)
  select p.id, c.id, s.id, d.id, '2030-01-05 08:00+00', '2030-01-05 08:30+00' from public.patients p, public.clinics c, public.services s, public.doctors d
  where c.slug = 'al-mughayyir' and s.slug = 'orthodontics' and d.slug = 'orthodontist' and p.phone = '+970591234568'`);
expect("another doctor at the same time is fine", (await count("public.appointments")) === 3);

await rejects("'proposed' without a token", `update public.appointments set status = 'proposed' where number = 1001`);
await rejects("patient note over 200 characters", `update public.appointments set patient_note = repeat('ا', 201) where number = 1001`);

// ---------- 1.8: staff (D-27) and before/after cases (D-19) ----------
await db.exec(`insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002'), ('00000000-0000-0000-0000-000000000003')`);
await db.exec(`insert into public.staff (user_id, name, role, doctor_id)
  select '00000000-0000-0000-0000-000000000001', 'الدكتورة نبال محاسنة', 'owner', id from public.doctors where slug = 'nibal-mahasneh'`);
await db.exec(`insert into public.staff (user_id, name, role, permissions)
  values ('00000000-0000-0000-0000-000000000002', 'موظفة استقبال', 'reception', '{appointments,patients}')`);
expect("owner and reception saved", (await count("public.staff")) === 2);
await rejects("a second owner", `insert into public.staff (user_id, name, role)
  values ('00000000-0000-0000-0000-000000000003', 'مالك ثاني', 'owner')`);
await rejects("an unknown permission", `insert into public.staff (user_id, name, role, permissions)
  values ('00000000-0000-0000-0000-000000000003', 'تجربة', 'reception', '{everything}')`);
await rejects("a doctor without a doctors row", `insert into public.staff (user_id, name, role)
  values ('00000000-0000-0000-0000-000000000003', 'طبيب', 'doctor')`);
await rejects("the same login twice", `insert into public.staff (user_id, name, role)
  values ('00000000-0000-0000-0000-000000000002', 'تكرار', 'reception')`);

const gallery = (consent) => `insert into public.gallery_items (category, title, before_path, after_path, consent_confirmed)
  values ('تبييض', 'تبييض بجلستين', 'cases/1-before.webp', 'cases/1-after.webp', ${consent})`;
await db.exec(gallery("true"));
expect("a case with consent saved", (await count("public.gallery_items")) === 1);
await rejects("a case without consent (false)", gallery("false"));
await rejects("a case without consent (empty)", gallery("null"));
expect("cases have no patient link (D-19)", (await one(`select count(*)::int n from information_schema.columns
  where table_schema = 'public' and table_name = 'gallery_items' and column_name like '%patient%'`)).n === 0);

// ---------- API grants: the site can read its content, never patient data ----------
const can = async (role, table, priv = "select") =>
  (await one(`select has_table_privilege('${role}', 'public.${table}', '${priv}') as ok`)).ok;
expect("visitors can read clinics, services and cases",
  (await can("anon", "clinics")) && (await can("anon", "services")) && (await can("anon", "gallery_items")));
expect("visitors can't read patients, appointments or staff",
  !(await can("anon", "patients")) && !(await can("anon", "appointments")) && !(await can("anon", "staff")));
expect("visitors can't change site content", !(await can("anon", "clinics", "insert")) && !(await can("anon", "services", "update")));
expect("the server key works on every table", (await one(`select bool_and(has_table_privilege('service_role', c.oid, 'select,insert,update,delete')) ok
  from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'`)).ok);

const rls = (await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`)).rows;
expect("RLS on every table" + (rls.length ? ` (missing: ${rls.map((r) => r.relname)})` : ""), rls.length === 0);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
