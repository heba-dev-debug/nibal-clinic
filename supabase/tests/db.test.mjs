// `npm run test:db` (task 1.13): runs every migration + seed.sql in an in-memory Postgres (PGlite) and checks the rules.
// No Docker and no Supabase project needed. Add a check here with every migration that adds a rule.
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const db = new PGlite({ extensions: { btree_gist } });

// What Supabase provides that plain Postgres doesn't: the API roles, auth.users and auth.uid() (the signed-in user),
// and the two Storage tables the migrations add rows and policies to.
const STORAGE = `
  create schema storage;
  create table storage.buckets (id text primary key, name text not null, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id),
    name text, owner uuid);
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated, service_role;
  grant select, insert, update, delete on storage.objects to anon, authenticated;`;
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
  set timezone = 'UTC';
  ${STORAGE}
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

// ---------- 1.9: RLS, acting as each kind of user ----------
const OWNER = "00000000-0000-0000-0000-000000000001";
const RECEPTION = "00000000-0000-0000-0000-000000000002";
const PATIENT = "00000000-0000-0000-0000-000000000003"; // a signed-in patient, not staff
await db.exec(`update public.patients set user_id = '${PATIENT}' where phone = '+970591234567'`);
await db.exec(`update public.services set is_visible = false where slug = 'skin-boosters'`);

// Runs sql as a visitor (no user) or as a signed-in user, the way the Supabase API would.
const as = async (user, sql) => {
  await db.exec(`set role ${user ? "authenticated" : "anon"}; select set_config('request.jwt.claim.sub', '${user ?? ""}', false)`);
  try { return await db.query(sql); }
  finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false)`); }
};
const seen = async (user, table) => (await as(user, `select count(*)::int n from ${table}`)).rows[0].n;
const changed = async (user, sql) => (await as(user, sql)).affectedRows;
const refused = async (name, user, sql) => {
  try { await as(user, sql); expect(name + " (should be refused)", false); }
  catch { expect(name, true); }
};

// visitors
await refused("visitor reads patients", null, `select * from public.patients`);
await refused("visitor reads appointments", null, `select * from public.appointments`);
expect("visitor sees visible services only (7 of 8)", (await seen(null, "public.services")) === 7);

// a signed-in patient
expect("patient sees only their own row", (await seen(PATIENT, "public.patients")) === 1);
expect("patient sees only their own appointments (1 of 3)", (await seen(PATIENT, "public.appointments")) === 1);
expect("patient sees no staff", (await seen(PATIENT, "public.staff")) === 0);
await refused("patient books directly in appointments", PATIENT, `insert into public.appointments
  (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at)
  select p.id, c.id, s.id, d.id, '2030-02-01 08:00+00', '2030-02-01 08:30+00'
  from public.patients p, public.clinics c, public.services s, public.doctors d
  where p.user_id = '${PATIENT}' and c.slug = 'deir-abu-daif' and s.slug = 'cleaning' and d.slug = 'nibal-mahasneh'`);
expect("patient can't change a clinic", (await changed(PATIENT, `update public.clinics set name = 'x'`)) === 0);

// reception: {appointments, patients}
expect("reception sees all patients", (await seen(RECEPTION, "public.patients")) === 2);
expect("reception sees all appointments", (await seen(RECEPTION, "public.appointments")) === 3);
expect("reception sees only their own staff row", (await seen(RECEPTION, "public.staff")) === 1);
expect("reception sees visible services only", (await seen(RECEPTION, "public.services")) === 7);
expect("reception can't change a clinic", (await changed(RECEPTION, `update public.clinics set name = 'x'`)) === 0);
expect("reception can't give themselves more permissions",
  (await changed(RECEPTION, `update public.staff set permissions = '{appointments,patients,medical,finance,settings}'`)) === 0);
expect("reception can't delete an appointment", (await changed(RECEPTION, `delete from public.appointments`)) === 0);
expect("reception confirms an appointment", (await changed(RECEPTION, `update public.appointments set status = 'confirmed' where number = 1001`)) === 1);
await refused("reception changes the history", RECEPTION, `update public.appointment_events set note = 'x'`);

// the owner
expect("owner sees hidden services too (8)", (await seen(OWNER, "public.services")) === 8);
expect("owner changes a clinic", (await changed(OWNER, `update public.clinics set area = area where slug = 'al-mughayyir'`)) === 1);
expect("owner sees all staff", (await seen(OWNER, "public.staff")) === 2);

// a staff member who was switched off loses everything at once
await db.exec(`update public.staff set is_active = false where user_id = '${RECEPTION}'`);
expect("switched-off reception sees no patients", (await seen(RECEPTION, "public.patients")) === 0);
await db.exec(`update public.staff set is_active = true where user_id = '${RECEPTION}'`);

// ---------- 1.14: the medical file (D-13), only for `medical` ----------
const DOCTOR = "00000000-0000-0000-0000-000000000004";  // the orthodontist, {medical}
const FINANCE = "00000000-0000-0000-0000-000000000005"; // finance only
await db.exec(`insert into auth.users (id) values ('${DOCTOR}'), ('${FINANCE}');
  insert into public.staff (user_id, name, role, permissions, doctor_id)
    select '${DOCTOR}', 'أخصائية التقويم', 'doctor', '{appointments,medical}', id from public.doctors where slug = 'orthodontist';
  insert into public.staff (user_id, name, role, permissions) values ('${FINANCE}', 'محاسبة', 'reception', '{finance}')`);
const patientA = `(select id from public.patients where phone = '+970591234567')`;
const patientB = `(select id from public.patients where phone = '+970591234568')`;
const visitSql = (patient, extra = "") => `insert into public.visits (patient_id, clinic_id, doctor_id, diagnosis${extra ? ", appointment_id" : ""})
  select ${patient}, c.id, d.id, 'تسوّس بسيط'${extra ? `, ${extra}` : ""} from public.clinics c, public.doctors d
  where c.slug = 'deir-abu-daif' and d.slug = 'nibal-mahasneh'`;
const logCount = async () => (await one(`select count(*)::int n from public.medical_access_log`)).n;

// the owner writes a visit and a procedure: both land, and both are logged as 'edit'
expect("owner adds a visit", (await changed(OWNER, visitSql(patientA, `(select id from public.appointments where number = 1001)`))) === 1);
expect("owner adds a procedure", (await changed(OWNER, `insert into public.procedures (patient_id, visit_id, tooth, description, cost)
  select patient_id, id, 36, 'حشوة', 150 from public.visits limit 1`)) === 1);
expect("each edit is logged", (await logCount()) === 2);

// the shape of the file
await refused("a visit on another patient's appointment", OWNER,
  visitSql(patientA, `(select id from public.appointments where patient_id = ${patientB} limit 1)`));
await refused("a procedure on another patient's visit", OWNER, `insert into public.procedures (patient_id, visit_id, description)
  select ${patientB}, id, 'تنظيف' from public.visits limit 1`);
await refused("a tooth number that doesn't exist (19)", OWNER, `insert into public.procedures (patient_id, tooth, description) values (${patientA}, 19, 'خطأ')`);
await refused("a child tooth that doesn't exist (57)", OWNER, `insert into public.procedures (patient_id, tooth, description) values (${patientA}, 57, 'خطأ')`);
await refused("a negative cost", OWNER, `insert into public.procedures (patient_id, description, cost) values (${patientA}, 'خطأ', -5)`);
await refused("'done' without a date", OWNER, `update public.procedures set status = 'done'`);

// who sees the medical file
expect("a doctor with medical sees the visit", (await seen(DOCTOR, "public.visits")) === 1);
expect("reception sees no visits", (await seen(RECEPTION, "public.visits")) === 0);
expect("reception sees no procedures", (await seen(RECEPTION, "public.procedures")) === 0);
expect("finance sees no visits (costs come through a view, 1.15)", (await seen(FINANCE, "public.visits")) === 0);
expect("a patient doesn't see their own medical file (v1)", (await seen(PATIENT, "public.visits")) === 0);
await refused("a visitor reads visits", null, `select * from public.visits`);
await refused("reception writes a visit", RECEPTION, visitSql(patientA));

// opening a file is logged; only the owner reads the log; nobody erases it
await as(DOCTOR, `select public.log_medical_view(${patientA})`);
expect("opening a file is logged as 'view'", (await one(`select action from public.medical_access_log order by id desc limit 1`)).action === "view");
await refused("reception can't log a view (no medical)", RECEPTION, `select public.log_medical_view(${patientA})`);
expect("only the owner reads the log", (await seen(OWNER, "public.medical_access_log")) === 3 && (await seen(DOCTOR, "public.medical_access_log")) === 0);
await refused("the owner erases the log", OWNER, `delete from public.medical_access_log`);
await refused("staff write to the log directly", DOCTOR, `insert into public.medical_access_log (staff_id, patient_id, action)
  select id, ${patientA}, 'view' from public.staff limit 1`);

// ---------- 1.15: money (D-12), only for `finance` ----------
const deir = `(select id from public.clinics where slug = 'deir-abu-daif')`;
// the filling (150) is done; a crown (80) is only planned, so it isn't owed yet
await as(OWNER, `update public.procedures set status = 'done', done_on = current_date where description = 'حشوة'`);
await as(OWNER, `insert into public.procedures (patient_id, description, cost) values (${patientA}, 'تلبيسة', 80)`);
const pay = (patient, amount, extra = "") => `insert into public.payments (patient_id, clinic_id, amount${extra ? ", procedure_id" : ""})
  values (${patient}, ${deir}, ${amount}${extra ? `, ${extra}` : ""})`;
// finance can't read procedures (medical only); it picks the procedure from procedure_costs, like the dashboard will
const fillingId = (await as(FINANCE, `select id from public.procedure_costs where description = 'حشوة'`)).rows[0]?.id;
expect("finance finds the procedure through procedure_costs", Boolean(fillingId));
const filling = `'${fillingId}'`;

expect("finance records a payment for a procedure", (await changed(FINANCE, pay(patientA, 100, filling))) === 1);
expect("finance records an expense", (await changed(FINANCE, `insert into public.expenses (clinic_id, category, amount) values (${deir}, 'مواد', 40)`)) === 1);
await refused("a payment for another patient's procedure", FINANCE, pay(patientB, 50, filling));
await refused("a payment of zero", FINANCE, pay(patientA, 0));
await refused("an expense in an unknown category", FINANCE, `insert into public.expenses (clinic_id, category, amount) values (${deir}, 'سفر', 10)`);

const balanceA = async (user) => (await as(user, `select balance::float b from public.patient_balances where phone = '+970591234567'`)).rows[0]?.b;
expect("balance = done procedures - payments (150 - 100 = 50; the planned 80 isn't owed)", (await balanceA(FINANCE)) === 50);
const today = (await as(FINANCE, `select revenue::float r, expenses::float e, net::float n from public.finance_by_day
  where clinic_id = ${deir} and day = (now() at time zone 'Asia/Hebron')::date`)).rows[0];
expect("today at Deir Abu Daif: revenue 100, expenses 40, net 60", today?.r === 100 && today?.e === 40 && today?.n === 60);
expect("finance sees what each procedure costs", (await seen(FINANCE, "public.procedure_costs")) === 2);
expect("the cost view has no medical columns", (await one(`select count(*)::int n from information_schema.columns where table_schema = 'public'
  and table_name = 'procedure_costs' and column_name in ('diagnosis', 'medical_notes', 'treatment_plan', 'visit_id', 'tooth')`)).n === 0);

// nobody else sees money
for (const [who, user] of [["reception", RECEPTION], ["a doctor without finance", DOCTOR], ["a patient", PATIENT]]) {
  expect(`${who} sees no payments, expenses, balances or daily totals`,
    (await seen(user, "public.payments")) + (await seen(user, "public.expenses")) +
    (await seen(user, "public.patient_balances")) + (await seen(user, "public.finance_by_day")) === 0);
}
expect("a doctor with medical still sees procedure costs (their own work)", (await seen(DOCTOR, "public.procedure_costs")) === 2);
expect("reception sees no procedure costs", (await seen(RECEPTION, "public.procedure_costs")) === 0);
await refused("a visitor reads balances", null, `select * from public.patient_balances`);
await refused("a visitor reads payments", null, `select * from public.payments`);

// money records: finance corrects, only the owner deletes
expect("finance can't delete a payment", (await changed(FINANCE, `delete from public.payments`)) === 0);
expect("finance corrects a payment", (await changed(FINANCE, `update public.payments set method = 'card'`)) === 1);
expect("the owner deletes an expense", (await changed(OWNER, `delete from public.expenses`)) === 1);

// ---------- 1.5: free times, decided by the database (D-30) ----------
const hebronToday = `(now() at time zone 'Asia/Hebron')::date`;
const nextDay = async (dow) => (await one(`select d::date::text d from generate_series(${hebronToday} + 2, ${hebronToday} + 8, interval '1 day') d
  where extract(dow from d) = ${dow}`)).d;
const idOf = async (table, slug) => (await one(`select id from public.${table} where slug = '${slug}'`)).id;
const DEIR = await idOf("clinics", "deir-abu-daif"), MUG = await idOf("clinics", "al-mughayyir");
const CLEANING = await idOf("services", "cleaning"), WHITENING = await idOf("services", "whitening");
const ROOT_CANAL = await idOf("services", "root-canal"), ORTHO = await idOf("services", "orthodontics");
const NIBAL = await idOf("doctors", "nibal-mahasneh");
const SAT = await nextDay(6), FRI = await nextDay(5), SUN = await nextDay(0);
// asked as a visitor, like the site
const times = async (clinic, service, date) => (await as(null, `select to_char(starts_at at time zone 'Asia/Hebron', 'HH24:MI') t
  from public.get_available_slots('${clinic}', '${service}', '${date}')`)).rows.map((r) => r.t);
const at = (date, hhmm) => `('${date}'::date + '${hhmm}'::time) at time zone 'Asia/Hebron'`;
const book = (clinic, date, from, to, status = "requested") => db.exec(`insert into public.appointments
  (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status)
  values (${patientB}, '${clinic}', '${CLEANING}', '${NIBAL}', ${at(date, from)}, ${at(date, to)}, '${status}')`);

let t = await times(DEIR, CLEANING, SAT);
expect("Saturday at Deir Abu Daif: cleaning every 30 min, 09:00 to 15:30 (14 times)", t.length === 14 && t[0] === "09:00" && t.at(-1) === "15:30");
t = await times(DEIR, WHITENING, SAT);
expect("a 60-minute service must end by 16:00: last start 15:00", t.at(-1) === "15:00" && t.length === 13);
expect("Al-Mughayyir is closed on Saturday", (await times(MUG, CLEANING, SAT)).length === 0);
expect("nobody works on Friday", (await times(DEIR, CLEANING, FRI)).length === 0);
expect("root canal isn't offered at Al-Mughayyir", (await times(MUG, ROOT_CANAL, SUN)).length === 0);
expect("a hidden service has no times", (await times(DEIR, await idOf("services", "skin-boosters"), SAT)).length === 0);
expect("yesterday has no times", (await times(DEIR, CLEANING, (await one(`select (${hebronToday} - 1)::text d`)).d)).length === 0);
expect("more than 30 days ahead has no times", (await times(DEIR, CLEANING, (await one(`select (${hebronToday} + 31)::text d`)).d)).length === 0);

// the visiting orthodontist: only on her visit days, at that clinic (D-28)
const visit = await one(`select date::text d, clinic_id c from public.doctor_sessions where date > ${hebronToday} order by date limit 1`);
t = (await as(null, `select to_char(starts_at at time zone 'Asia/Hebron', 'HH24:MI') t, doctor_name n
  from public.get_available_slots('${visit.c}', '${ORTHO}', '${visit.d}')`)).rows;
expect("orthodontics on her visit day: 10:00 to 14:30 with the orthodontist", t.length === 10 && t[0].t === "10:00" && t.every((r) => r.n === "أخصائية التقويم"));
expect("no orthodontics on a normal day", (await times(DEIR, ORTHO, SAT)).length === 0);

// what takes a time away
await book(DEIR, SAT, "10:00", "10:30");
t = await times(DEIR, CLEANING, SAT);
expect("a requested appointment takes its time", !t.includes("10:00") && t.includes("10:30"));
expect("a 60-minute service can't start 30 min before it", !(await times(DEIR, WHITENING, SAT)).includes("09:30"));
await book(DEIR, SAT, "11:00", "11:30", "cancelled");
expect("a cancelled appointment frees its time", (await times(DEIR, CLEANING, SAT)).includes("11:00"));
await book(MUG, SAT, "12:00", "12:30");
expect("the doctor booked at the other clinic isn't free here (D-31)", !(await times(DEIR, CLEANING, SAT)).includes("12:00"));
await db.exec(`insert into public.time_off (starts_at, ends_at, reason) values (${at(SAT, "13:00")}, ${at(SAT, "14:00")}, 'اجتماع')`);
t = await times(DEIR, CLEANING, SAT);
expect("closed hours at both clinics take 13:00 and 13:30", !t.includes("13:00") && !t.includes("13:30") && t.includes("14:00"));
await db.exec(`insert into public.time_off (clinic_id, starts_at, ends_at) values ('${MUG}', ${at(SAT, "15:00")}, ${at(SAT, "16:00")})`);
expect("closing the other clinic doesn't close this one", (await times(DEIR, CLEANING, SAT)).includes("15:00"));

// time rules
expect("nothing sooner than 2 hours from now (min_notice_hours)", (await one(`select count(*)::int n from public.clinics c,
  lateral public.get_available_slots(c.id, '${CLEANING}', ${hebronToday}) s where s.starts_at < now() + interval '2 hours'`)).n === 0);
// "أقل مدة قبل الموعد" in days: 1 (24 hours) means any time from tomorrow, even less than 24 hours away
const tomorrowAt = (hm) => `((((now() at time zone 'Asia/Hebron')::date + 1) + time '${hm}') at time zone 'Asia/Hebron')`;
const notice = async (ts, h) => (await one(`select public.notice_ok(${ts}, ${h}) ok`)).ok;
expect("1 day: tomorrow at 00:30 is allowed, however close it is", await notice(tomorrowAt("00:30"), 24));
expect("1 day: later today is not", !(await notice(`now() + interval '1 minute'`, 24)));
expect("2 days: tomorrow is not, the day after is", !(await notice(tomorrowAt("23:30"), 48)) && (await notice(`${tomorrowAt("00:30")} + interval '1 day'`, 48)));
expect("under a day it stays hours: 2 hours", !(await notice(`now() + interval '90 minutes'`, 2)) && (await notice(`now() + interval '150 minutes'`, 2)));
expect("09:00 Hebron is 06:00 UTC in summer and 07:00 UTC in winter",
  await one(`select to_char(${at("2026-07-01", "09:00")} at time zone 'UTC', 'HH24:MI') s, to_char(${at("2026-12-01", "09:00")} at time zone 'UTC', 'HH24:MI') w`)
    .then((r) => r.s === "06:00" && r.w === "07:00"));
expect("every open day in the next month starts at 09:00 local, across any clock change",
  (await one(`select bool_and(first = '09:00') ok from (
    select (select to_char(min(starts_at) at time zone 'Asia/Hebron', 'HH24:MI') from public.get_available_slots('${DEIR}', '${CLEANING}', d::date)) first
    from generate_series(${hebronToday} + 1, ${hebronToday} + 30, interval '1 day') d) x where first is not null`)).ok === true);

// the calendar
const days = (await as(null, `select extract(dow from d)::int w from public.get_open_days('${DEIR}', '${CLEANING}', ${hebronToday} + 1, ${hebronToday} + 14) d`)).rows;
expect("open days at Deir Abu Daif are Sat, Mon and Wed only", days.length >= 5 && days.every((r) => [6, 1, 3].includes(r.w)));
expect("asking for a year of days returns at most 62", (await one(`select count(*)::int n from public.get_open_days('${DEIR}', '${CLEANING}', ${hebronToday}, ${hebronToday} + 365) d`)).n <= 62);

// ---------- 1.6: booking from the site (D-30, D-32, D-33) ----------
const MON = await nextDay(1);
// books as a visitor, like the site, and returns the function's JSON answer
const request = async ({ clinic = DEIR, service = CLEANING, date = SAT, time, startsAt, name = "سارة أحمد", phone = "+970599000001", note = null, doctor = null }) =>
  (await as(null, `select public.book_appointment('${clinic}', '${service}', ${startsAt ?? at(date, time)},
    '${name}', '${phone}', ${note === null ? "null" : `'${note}'`}, ${doctor ? `'${doctor}'` : "null"}) r`)).rows[0].r;

let r = await request({ time: "14:30" });
expect("a visitor books a free time: ok, with a number", r.ok === true && Number(r.number) > 1001 && r.clinic_name === "عيادة دير أبو ضعيف");
const saved = await one(`select a.status, a.source, a.access_token_hash h, p.full_name, p.phone, a.ends_at - a.starts_at len
  from public.appointments a join public.patients p on p.id = a.patient_id where a.number = ${r.number}`);
expect("it's saved as a request from the web, for a new patient", saved.status === "requested" && saved.source === "web" && saved.phone === "+970599000001");
expect("it lasts as long as the service (30 min)", saved.len.minutes === 30 || saved.len === "00:30:00");
expect("the private link token is long and only its hash is stored (D-33)", /^[0-9a-f]{48}$/.test(r.access_token)
  && saved.h === (await one(`select encode(sha256(convert_to('${r.access_token}', 'UTF8')), 'hex') h`)).h && saved.h !== r.access_token);
expect("the booking is in the history", (await one(`select count(*)::int n from public.appointment_events where appointment_number = ${r.number} and action = 'created'`)).n === 1);
expect("the booked time disappears from the free times", !(await times(DEIR, CLEANING, SAT)).includes("14:30"));

// what the function refuses, with the reason the site shows
expect("the same time again → slot_taken", (await request({ time: "14:30", phone: "+970599000002" })).error === "slot_taken");
expect("closed hours → outside_hours", (await request({ time: "13:00", phone: "+970599000002" })).error === "outside_hours");
expect("Friday → outside_hours", (await request({ date: FRI, time: "10:00", phone: "+970599000002" })).error === "outside_hours");
expect("a time off the 30-minute grid (09:15) → outside_hours", (await request({ time: "09:15", phone: "+970599000002" })).error === "outside_hours");
expect("a service the doctor doesn't do → outside_hours", (await request({ time: "09:00", phone: "+970599000002", doctor: await idOf("doctors", "orthodontist") })).error === "outside_hours");
expect("in one hour → too_soon", (await request({ startsAt: "date_trunc('hour', now()) + interval '1 hour'", phone: "+970599000002" })).error === "too_soon");
expect("in 40 days → too_far", (await request({ date: (await one(`select (${hebronToday} + 40)::text d`)).d, time: "10:00", phone: "+970599000002" })).error === "too_far");
expect("a phone without the country code → invalid_phone", (await request({ time: "09:00", phone: "0599000002" })).error === "invalid_phone");
expect("a one-letter name → invalid_input", (await request({ time: "09:00", name: "س" })).error === "invalid_input");
expect("a note over 200 characters → invalid_input", (await request({ time: "09:00", note: "ا".repeat(201) })).error === "invalid_input");

// one phone number, at most 3 upcoming requests (D-32); a known number keeps its name
expect("2nd booking for the same number", (await request({ time: "15:00", name: "اسم ثاني" })).ok === true);
expect("3rd booking for the same number", (await request({ date: MON, time: "09:00" })).ok === true);
expect("4th upcoming booking → rate_limited", (await request({ date: MON, time: "09:30" })).error === "rate_limited");
expect("a known number keeps its first name", (await one(`select full_name from public.patients where phone = '+970599000001'`)).full_name === "سارة أحمد");
expect("one patient row per number", (await one(`select count(*)::int n from public.patients where phone = '+970599000001'`)).n === 1);
await refused("a visitor still can't read appointments", null, `select * from public.appointments`);

// ---------- 1.7: the doctor's decisions and the patient's answer (D-10, D-34) ----------
const apptAt = async (date, time) => (await one(`select id, number from public.appointments
  where starts_at = ${at(date, time)} and status not in ('cancelled', 'rejected') order by number desc limit 1`));
const call = async (user, sql) => (await as(user, `select ${sql} r`)).rows[0].r;
const statusOf = async (id) => (await one(`select status from public.appointments where id = '${id}'`)).status;
const setStatus = (user, id, status, reason = null) =>
  call(user, `public.set_appointment_status('${id}', '${status}', ${reason ? `'${reason}'` : "null"})`);
const propose = (user, id, date, time) => call(user, `public.propose_new_time('${id}', ${at(date, time)})`);
const respond = (token, accept) => call(null, `public.respond_to_proposal('${token}', ${accept})`);

const A = await apptAt(SAT, "14:30"), B = await apptAt(SAT, "15:00"), C = await apptAt(MON, "09:00");
expect("finance can't decide on appointments → forbidden", (await setStatus(FINANCE, A.id, "confirmed")).error === "forbidden");
await refused("a visitor can't call set_appointment_status", null, `select public.set_appointment_status('${A.id}', 'confirmed')`);
expect("reception accepts a request", (await setStatus(RECEPTION, A.id, "confirmed")).ok === true && (await statusOf(A.id)) === "confirmed");
expect("the decision is in the history, with who and from → to", (await one(`select count(*)::int n from public.appointment_events
  where appointment_id = '${A.id}' and action = 'status' and from_status = 'requested' and to_status = 'confirmed' and actor = '${RECEPTION}'`)).n === 1);
expect("accepting twice → invalid_input", (await setStatus(RECEPTION, A.id, "confirmed")).error === "invalid_input");
expect("confirmed can't jump to completed", (await setStatus(RECEPTION, A.id, "completed")).error === "invalid_input");
await refused("even a direct update can't skip a step", RECEPTION, `update public.appointments set status = 'completed' where id = '${A.id}'`);
expect("arrived, then completed", (await setStatus(RECEPTION, A.id, "arrived")).ok && (await setStatus(RECEPTION, A.id, "completed")).ok);

expect("reject with a reason", (await setStatus(RECEPTION, B.id, "rejected", "الدكتورة مسافرة")).ok === true
  && (await one(`select reject_reason from public.appointments where id = '${B.id}'`)).reject_reason === "الدكتورة مسافرة");
expect("a rejected request is final", (await setStatus(RECEPTION, B.id, "confirmed")).error === "invalid_input");
expect("a rejected request frees its time", (await times(DEIR, CLEANING, SAT)).includes("15:00"));

// proposing another time holds it; the first time is free again
const pC = await propose(RECEPTION, C.id, MON, "10:00");
const rowC = await one(`select status, to_char(previous_starts_at at time zone 'Asia/Hebron', 'HH24:MI') prev,
  to_char(starts_at at time zone 'Asia/Hebron', 'HH24:MI') now from public.appointments where id = '${C.id}'`);
expect("propose 10:00 instead of 09:00", pC.ok === true && /^[0-9a-f]{48}$/.test(pC.proposal_token) && rowC.status === "proposed" && rowC.prev === "09:00" && rowC.now === "10:00");
t = await times(DEIR, CLEANING, MON);
expect("the proposed time is held, the old one is free", !t.includes("10:00") && t.includes("09:00"));
const D = (await request({ service: WHITENING, date: MON, time: "11:00", phone: "+970599000003" }));
const dId = (await apptAt(MON, "11:00")).id;
expect("proposing a time that's held → slot_taken", D.ok && (await propose(RECEPTION, dId, MON, "10:00")).error === "slot_taken");
const pD = await propose(RECEPTION, dId, MON, "11:30");
expect("moving an hour-long visit by 30 min isn't blocked by itself", pD.ok === true);
expect("a rejected request can't get a proposal", (await propose(RECEPTION, B.id, MON, "13:00")).error === "invalid_input");

// the patient answers from the link
expect("a wrong link → proposal_expired", (await respond("0".repeat(48), true)).error === "proposal_expired");
expect("the patient accepts → confirmed", (await respond(pC.proposal_token, true)).state === "accepted" && (await statusOf(C.id)) === "confirmed");
expect("the used reply link is remembered (3.8 shows 'already answered')", (await one(`select proposal_token_hash h from public.appointments where id = '${C.id}'`)).h !== null);
expect("the same link again → proposal_expired", (await respond(pC.proposal_token, true)).error === "proposal_expired");
expect("the patient declines → cancelled by the patient", (await respond(pD.proposal_token, false)).state === "declined"
  && (await one(`select status, cancelled_by from public.appointments where id = '${dId}'`)).cancelled_by === "patient");
expect("a declined proposal frees its time", (await times(DEIR, WHITENING, MON)).includes("11:30"));

// unanswered proposals expire
await request({ date: MON, time: "13:00", phone: "+970599000004" });
const E = await apptAt(MON, "13:00"), pE = await propose(RECEPTION, E.id, MON, "13:30");
await db.exec(`update public.appointments set proposal_expires_at = now() - interval '1 minute' where id = '${E.id}'`);
expect("answering after the deadline → proposal_expired, and the time is let go",
  (await respond(pE.proposal_token, true)).error === "proposal_expired" && (await statusOf(E.id)) === "cancelled");
await request({ date: MON, time: "14:00", phone: "+970599000005" });
const F = await apptAt(MON, "14:00");
await propose(RECEPTION, F.id, MON, "14:30");
await db.exec(`update public.appointments set proposal_expires_at = now() - interval '1 minute' where id = '${F.id}'`);
expect("expire_proposals() cancels unanswered proposals", (await one(`select public.expire_proposals() n`)).n === 1 && (await statusOf(F.id)) === "cancelled");

// D-34: deleting a mistaken appointment leaves its number in the history
await as(OWNER, `delete from public.appointments where id = '${F.id}'`);
expect("a deleted appointment is logged with its number", (await one(`select count(*)::int n from public.appointment_events
  where appointment_number = ${F.number} and action = 'deleted' and actor = '${OWNER}'`)).n === 1);

// ---------- 3.8, 3.9: the links in the patient's WhatsApp messages (D-10, D-33) ----------
const linkOf = async (token) => call(null, `public.get_appointment_by_token('${token}')`);
const proposalOf = async (token) => call(null, `public.get_proposal('${token}')`);
const local = (iso) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Hebron", hour: "2-digit", minute: "2-digit" });

const G = await request({ date: MON, time: "15:00", phone: "+970599000006" });
let link = await linkOf(G.access_token);
expect("the private link shows the appointment: first name only, no phone",
  link.number === G.number && link.first_name === "سارة" && link.status === "requested" && !JSON.stringify(link).includes("+970"));
expect("an upcoming request can be cancelled from the link", link.can_cancel === true && link.proposal === null);
expect("a wrong private link shows nothing", (await linkOf("f".repeat(48))) === null);

const gId = (await apptAt(MON, "15:00")).id;
const pG = await propose(RECEPTION, gId, MON, "15:30");
link = await linkOf(G.access_token);
expect("the private link shows the proposal with the first time asked", link.status === "proposed" && local(link.proposal.requested_starts_at) === "15:00");
let prop = await proposalOf(pG.proposal_token);
expect("the reply page: open, 15:00 asked, 15:30 proposed", prop.state === "open" && local(prop.requested_starts_at) === "15:00"
  && local(prop.proposed_starts_at) === "15:30" && prop.clinic_name === "عيادة دير أبو ضعيف");
expect("the patient can answer from the private link too", (await respond(G.access_token, true)).state === "accepted");
expect("the reply page then says 'accepted'", (await proposalOf(pG.proposal_token)).state === "accepted");
expect("a declined proposal says 'declined'", (await proposalOf(pD.proposal_token)).state === "declined");
expect("an expired proposal says 'expired'", (await proposalOf(pE.proposal_token)).state === "expired");
expect("a reply link that never existed shows nothing", (await proposalOf("0".repeat(48))) === null);

// cancelling from the link
await db.exec(`update public.clinic_settings set cancel_before_hours = 1000`);
expect("too close to the appointment → too_soon (the clinic's cancel window)", (await call(null, `public.cancel_by_token('${G.access_token}')`)).error === "too_soon");
await db.exec(`update public.clinic_settings set cancel_before_hours = 24`);
expect("the patient cancels from the link", (await call(null, `public.cancel_by_token('${G.access_token}')`)).ok === true
  && (await one(`select cancelled_by from public.appointments where id = '${gId}'`)).cancelled_by === "patient");
link = await linkOf(G.access_token);
expect("after cancelling: status cancelled, no more cancel button", link.status === "cancelled" && link.can_cancel === false);
expect("cancelling twice → invalid_input", (await call(null, `public.cancel_by_token('${G.access_token}')`)).error === "invalid_input");
expect("the cancelled time is free again", (await times(DEIR, CLEANING, MON)).includes("15:30"));
await db.exec(`update public.appointments set starts_at = now() - interval '3 days', ends_at = now() - interval '3 days' + interval '30 minutes' where id = '${gId}'`);
expect("the link stops working a day after the appointment", (await linkOf(G.access_token)) === null);

// ---------- 5.20: home page texts and the announcement ----------
expect("the home page texts start filled in", (await one(`select about_title from public.site_content`)).about_title.length > 0);
await rejects("only one row of site texts", `insert into public.site_content (id) values (false)`);
expect("a visitor reads the texts", (await seen(null, "public.site_content")) === 1);
expect("a visitor can't change the texts", (await changed(null, `update public.site_content set about_title = 'x'`).catch(() => 0)) === 0);
expect("reception can't change the texts", (await changed(RECEPTION, `update public.site_content set about_title = 'x'`)) === 0);
expect("the owner changes the texts", (await changed(OWNER, `update public.site_content set about_title = about_title`)) === 1);
await refused("a visitor puts up an announcement", null, `insert into public.announcements (text) values ('مرحبًا')`);
await refused("reception puts up an announcement", RECEPTION, `insert into public.announcements (text) values ('مرحبًا')`);
expect("the owner puts up an announcement", (await changed(OWNER, `insert into public.announcements (text) values ('العيادة مغلقة الخميس')`)) === 1);
await db.exec(`insert into public.announcements (text, starts_at, ends_at) values
  ('انتهى', now() - interval '3 days', now() - interval '1 day'), ('لسا ما بلّش', now() + interval '1 day', null)`);
expect("a visitor sees only the announcement showing now (1 of 3)", (await seen(null, "public.announcements")) === 1);
expect("the owner sees all announcements (3)", (await seen(OWNER, "public.announcements")) === 3);
await rejects("an announcement can't end before it starts", `insert into public.announcements (text, starts_at, ends_at) values ('غلط', now(), now() - interval '1 hour')`);
await rejects("an announcement needs text", `insert into public.announcements (text) values ('  ')`);

// ---------- 5.23, 6.1: the photos of "حالاتنا" in Storage ----------
const bucket = await one(`select public, file_size_limit from storage.buckets where id = 'gallery'`);
expect("the gallery bucket exists, public, 2 MB a photo", bucket?.public === true && Number(bucket.file_size_limit) === 2097152);
const photo = (bucketId = "gallery") => `insert into storage.objects (bucket_id, name) values ('${bucketId}', 'cases/x.webp')`;
expect("the owner uploads a case photo", (await changed(OWNER, photo())) === 1);
await refused("reception uploads a case photo", RECEPTION, photo());
await refused("a visitor uploads a case photo", null, photo());
await db.exec(`insert into storage.buckets (id, name) values ('other', 'other')`);
await refused("the owner can't upload to another bucket through this rule", OWNER, photo("other"));
expect("reception can't remove a case photo", (await changed(RECEPTION, `delete from storage.objects where bucket_id = 'gallery'`)) === 0);
expect("the owner removes a case photo", (await changed(OWNER, `delete from storage.objects where bucket_id = 'gallery'`)) === 1);

// ---------- 4.3: "مواعيدي", the signed-in patient changes their own appointments ----------
{
  const mine = (await one(`select id from public.patients where user_id = '${PATIENT}'`)).id;
  const other = (await one(`select id from public.patients where user_id is distinct from '${PATIENT}' limit 1`)).id;
  const appt = async (patient, startsAt, status = "confirmed", extra = "") => (await one(`insert into public.appointments
    (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status ${extra ? ", proposal_token_hash, proposal_expires_at, previous_starts_at" : ""})
    select '${patient}', c.id, s.id, d.id, ${startsAt}, ${startsAt} + interval '30 minutes', '${status}' ${extra}
    from public.clinics c, public.services s, public.doctors d
    where c.slug = 'deir-abu-daif' and s.slug = 'cleaning' and d.slug = 'nibal-mahasneh' returning id`)).id;
  const later = await appt(mine, `'2031-03-03 08:00+00'::timestamptz`);
  const soon = await appt(mine, `now() + interval '2 hours'`);
  const theirs = await appt(other, `'2031-03-03 10:00+00'::timestamptz`);
  const proposed = await appt(mine, `'2031-03-04 08:00+00'::timestamptz`, "proposed", `, 'h1', now() + interval '1 day', '2031-03-04 07:00+00'`);
  const declined = await appt(mine, `'2031-03-05 08:00+00'::timestamptz`, "proposed", `, 'h2', now() + interval '1 day', '2031-03-05 07:00+00'`);
  const expired = await appt(mine, `'2031-03-06 08:00+00'::timestamptz`, "proposed", `, 'h3', now() - interval '1 minute', '2031-03-06 07:00+00'`);
  const status = async (id) => (await one(`select status, cancelled_by from public.appointments where id = '${id}'`));

  expect("the patient cancels their own upcoming appointment",
    (await call(PATIENT, `public.cancel_my_appointment('${later}')`)).ok === true && (await status(later)).cancelled_by === "patient");
  expect("cancelling it again → invalid_input", (await call(PATIENT, `public.cancel_my_appointment('${later}')`)).error === "invalid_input");
  expect("too close to the time → too_soon", (await call(PATIENT, `public.cancel_my_appointment('${soon}')`)).error === "too_soon"
    && (await status(soon)).status === "confirmed");
  expect("someone else's appointment → invalid_input, untouched", (await call(PATIENT, `public.cancel_my_appointment('${theirs}')`)).error === "invalid_input"
    && (await status(theirs)).status === "confirmed");
  await refused("a visitor can't call it", null, `select public.cancel_my_appointment('${soon}')`);
  expect("the patient accepts the proposed time",
    (await call(PATIENT, `public.respond_to_my_proposal('${proposed}', true)`)).state === "accepted" && (await status(proposed)).status === "confirmed");
  expect("the patient declines a proposed time",
    (await call(PATIENT, `public.respond_to_my_proposal('${declined}', false)`)).state === "declined"
    && (await status(declined)).status === "cancelled" && (await status(declined)).cancelled_by === "patient");
  expect("an expired proposal → proposal_expired, and its time is freed",
    (await call(PATIENT, `public.respond_to_my_proposal('${expired}', true)`)).error === "proposal_expired" && (await status(expired)).status === "cancelled");
  expect("someone else's proposal → proposal_expired", (await call(RECEPTION, `public.respond_to_my_proposal('${proposed}', false)`)).error === "proposal_expired");
  await refused("the helper isn't callable from the API", PATIENT, `select public.my_appointment_for_update('${soon}')`);
  await db.exec(`delete from public.appointments where id in ('${later}', '${soon}', '${theirs}', '${proposed}', '${declined}', '${expired}')`);
}

// ---------- money, second round: monthly bills, income, debt reminders, the patient's own balance ----------
{
  const clinic = (await one(`select id from public.clinics where slug = 'al-mughayyir'`)).id;
  const rent = `insert into public.recurring_expenses (clinic_id, title, category, amount, due_day)
    values ('${clinic}', 'إيجار عيادة المغيّر', 'إيجار', 900, 5) returning id`;
  expect("the owner adds a monthly cost", (await changed(OWNER, rent)) === 1);
  await refused("reception can't add a monthly cost", RECEPTION, rent);
  expect("reception sees no monthly costs", (await seen(RECEPTION, "public.recurring_expenses")) === 0);
  await rejects("a due day after the 28th is refused", `insert into public.recurring_expenses (clinic_id, title, category, amount, due_day)
    values ('${clinic}', 'غلط', 'إيجار', 10, 31)`);
  const rec = (await one(`select id from public.recurring_expenses limit 1`)).id;
  const bill = `insert into public.expense_bills (recurring_id, clinic_id, month, title, category, amount, due_date)
    values ('${rec}', '${clinic}', '2031-05-01', 'إيجار عيادة المغيّر', 'إيجار', 900, '2031-05-05')`;
  expect("the owner makes this month's bill", (await changed(OWNER, bill)) === 1);
  await rejects("one bill per cost per month", bill);
  await rejects("a bill's month is its first day", `insert into public.expense_bills (clinic_id, month, title, category, amount, due_date)
    values ('${clinic}', '2031-05-07', 'x', 'إيجار', 1, '2031-05-07')`);

  const income = `insert into public.expenses (clinic_id, category, amount, kind) values ('${clinic}', 'دخل آخر', 200, 'income')`;
  expect("the owner records money in (إلها)", (await changed(OWNER, income)) === 1);
  await rejects("an unknown kind is refused", `insert into public.expenses (clinic_id, category, amount, kind) values ('${clinic}', 'أخرى', 1, 'gift')`);
  const today = (await one(`select coalesce(sum(revenue), 0)::float r, coalesce(sum(expenses), 0)::float e from public.finance_by_day
    where clinic_id = '${clinic}' and day = (now() at time zone 'Asia/Hebron')::date`)).r;
  expect("money in counts as income, not as an expense", (await as(OWNER, `select coalesce(sum(revenue), 0)::float r, coalesce(sum(expenses), 0)::float e
    from public.finance_by_day where clinic_id = '${clinic}' and day = (now() at time zone 'Asia/Hebron')::date`)).rows[0].r >= 200 && today === 0);

  const pid = (await one(`select id from public.patients limit 1`)).id;
  await refused("reception can't mark a debt reminder", RECEPTION, `select public.mark_debt_reminded('${pid}')`);
  await as(OWNER, `select public.mark_debt_reminded('${pid}')`);
  expect("the owner marks a debt reminder", (await one(`select debt_reminded_at is not null ok from public.patients where id = '${pid}'`)).ok);
  expect("balances show the last reminder", (await as(OWNER, `select count(*)::int n from public.patient_balances where debt_reminded_at is not null`)).rows.length === 1);

  const mine = (await one(`select id from public.patients where user_id = '${PATIENT}'`)).id;
  const other = (await one(`select id from public.patients where user_id is distinct from '${PATIENT}' limit 1`)).id;
  await db.exec(`insert into public.payments (patient_id, clinic_id, amount) values ('${mine}', '${clinic}', 70), ('${other}', '${clinic}', 999)`);
  const bal = await call(PATIENT, `public.get_my_balance()`);
  const own = await one(`select count(*)::int n, sum(amount)::float t from public.payments where patient_id = '${mine}'`);
  expect("the patient sees their own payments only (not the other patient's 999)", Number(bal.total_paid) === own.t
    && bal.payments.length === own.n && !bal.payments.some((x) => Number(x.amount) === 999));
  expect("someone without a patient row gets nothing", (await call(OWNER, `public.get_my_balance()`)) === null);
  await refused("a visitor can't ask for a balance", null, `select public.get_my_balance()`);
  await db.exec(`delete from public.payments where amount in (70, 999); delete from public.expenses where kind = 'income';
    delete from public.expense_bills; delete from public.recurring_expenses; update public.patients set debt_reminded_at = null`);
}

// ---------- 3.6: the doctor's devices for notifications ----------
const device = (user, endpoint) => `insert into public.push_subscriptions (staff_id, endpoint, p256dh, auth)
  select id, '${endpoint}', 'BKey', 'auth' from public.staff where user_id = '${user}'`;
expect("the owner adds her phone", (await changed(OWNER, device(OWNER, "https://push.example/owner"))) === 1);
expect("reception adds their own device", (await changed(RECEPTION, device(RECEPTION, "https://push.example/reception"))) === 1);
expect("each sees only their own devices", (await seen(OWNER, "public.push_subscriptions")) === 1 && (await seen(RECEPTION, "public.push_subscriptions")) === 1);
const ownerStaff = (await one(`select id from public.staff where user_id = '${OWNER}'`)).id;
await refused("nobody adds a device for someone else", RECEPTION, `insert into public.push_subscriptions (staff_id, endpoint, p256dh, auth)
  values ('${ownerStaff}', 'https://push.example/sneaky', 'k', 'a')`);
await refused("a visitor adds a device", null, `insert into public.push_subscriptions (staff_id, endpoint, p256dh, auth)
  select id, 'https://push.example/x', 'k', 'a' from public.staff limit 1`);
expect("a patient sees no devices", (await seen(PATIENT, "public.push_subscriptions")) === 0);
await rejects("a device address must be https", `insert into public.push_subscriptions (staff_id, endpoint, p256dh, auth)
  select id, 'http://push.example/plain', 'k', 'a' from public.staff limit 1`);
expect("reception can't remove the owner's phone", (await changed(RECEPTION, `delete from public.push_subscriptions where endpoint = 'https://push.example/owner'`)) === 0);

const rls = (await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`)).rows;
expect("RLS on every table" + (rls.length ? ` (missing: ${rls.map((r) => r.relname)})` : ""), rls.length === 0);

// ---------- deleting a patient completely (owner only), from the patient's file ----------
const left = async () => (await one(`select ((select count(*) from public.appointments where patient_id = ${patientA})
  + (select count(*) from public.visits where patient_id = ${patientA}) + (select count(*) from public.procedures where patient_id = ${patientA})
  + (select count(*) from public.payments where patient_id = ${patientA}) + (select count(*) from public.patients where id = ${patientA}))::int n`)).n;
expect("the patient to delete has appointments, a visit and more", (await left()) > 2);
expect("reception can't delete a patient", (await call(RECEPTION, `public.delete_patient(${patientA})`)).error === "forbidden");
expect("the owner deletes the patient with everything in the file", (await call(OWNER, `public.delete_patient(${patientA})`)).ok === true && (await left()) === 0);

// ---------- 1.10: the local sample data loads cleanly into a fresh database ----------
const dev = new PGlite({ extensions: { btree_gist } });
await dev.exec(`create role anon; create role authenticated; create role service_role;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role; set timezone = 'UTC';
  ${STORAGE}`);
for (const f of readdirSync(dir).sort()) await dev.exec(readFileSync(join(dir, f), "utf8"));
await dev.exec(readFileSync(join(root, "supabase", "seed.sql"), "utf8"));
let devOk = true;
try { await dev.exec(readFileSync(join(root, "supabase", "dev_sample_data.sql"), "utf8")); } catch (e) { devOk = false; console.log("      ", e.message); }
expect("dev_sample_data.sql loads after the migrations and seed", devOk);
if (devOk) {
  const n = async (sql) => (await dev.query(sql)).rows[0].n;
  expect("sample: 6 patients, 9 appointments in 6 different statuses",
    (await n(`select count(*)::int n from public.patients`)) === 6 && (await n(`select count(*)::int n from public.appointments`)) === 9
    && (await n(`select count(distinct status)::int n from public.appointments`)) === 6);
  expect("sample: every appointment is on its clinic's working day", (await n(`select count(*)::int n from public.appointments a
    join public.clinics c on c.id = a.clinic_id where extract(dow from a.starts_at at time zone 'Asia/Hebron')
    <> all (case c.slug when 'deir-abu-daif' then array[6, 1, 3] else array[0, 2, 4] end)`)) === 0);
  expect("sample: one patient still owes 50", (await n(`select count(*)::int n from public.patients p where (
    select coalesce(sum(cost), 0) from public.procedures where patient_id = p.id and status = 'done') - (
    select coalesce(sum(amount), 0) from public.payments where patient_id = p.id) = 50`)) === 1);
  expect("sample: only made-up +97059900xxxx numbers", (await n(`select count(*)::int n from public.patients where phone !~ '^\\+97059900'`)) === 0);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
