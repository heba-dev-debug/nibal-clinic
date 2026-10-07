// `npm run test:db` (task 1.13): runs every migration + seed.sql in an in-memory Postgres (PGlite) and checks the rules.
// No Docker and no Supabase project needed. Add a check here with every migration that adds a rule.
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const db = new PGlite({ extensions: { btree_gist } });

// What Supabase provides that plain Postgres doesn't: the API roles, auth.users and auth.uid() (the signed-in user).
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated, service_role;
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

const rls = (await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`)).rows;
expect("RLS on every table" + (rls.length ? ` (missing: ${rls.map((r) => r.relname)})` : ""), rls.length === 0);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
