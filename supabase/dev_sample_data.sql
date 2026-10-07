-- Task 1.10 (#23), part 2: sample data for LOCAL development only (`supabase db reset`), after seed.sql.
-- Fake patients (names and +97059900xxxx numbers are made up), appointments in every status around today,
-- a medical file, payments, expenses and a before/after case, so every screen has something to show.
-- It's NOT in config.toml's seed list on purpose, so `db push --include-seed` can never send it to the real project.
-- Load it by hand into the local database only, after `npx supabase db reset`:
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f supabase/dev_sample_data.sql
-- `npm run test:db` loads it too, to check it stays valid. Real patients only in production.

do $$
declare
  today date := (now() at time zone 'Asia/Hebron')::date;
  deir uuid := (select id from public.clinics where slug = 'deir-abu-daif');
  mug uuid := (select id from public.clinics where slug = 'al-mughayyir');
  nibal uuid := (select id from public.doctors where slug = 'nibal-mahasneh');
  cleaning uuid := (select id from public.services where slug = 'cleaning');
  checkup uuid := (select id from public.services where slug = 'checkup');
  fillings uuid := (select id from public.services where slug = 'fillings-gums');
  whitening uuid := (select id from public.services where slug = 'whitening');
  -- the nearest working day of a clinic on or after / on or before a date (0 = Sunday)
  next_deir date; next_deir2 date; next_mug date; next_mug2 date; last_deir date; last_mug date; last_deir2 date;
  p1 uuid; p2 uuid; p3 uuid; p4 uuid; p5 uuid; p6 uuid;
  a_done1 uuid; a_done2 uuid;
  v1 uuid; v2 uuid; pr1 uuid; pr2 uuid;
begin
  select min(d) into next_deir from generate_series(today + 1, today + 7, interval '1 day') d where extract(dow from d) in (6, 1, 3);
  select min(d) into next_deir2 from generate_series(next_deir + 1, next_deir + 7, interval '1 day') d where extract(dow from d) in (6, 1, 3);
  select min(d) into next_mug from generate_series(today + 1, today + 7, interval '1 day') d where extract(dow from d) in (0, 2, 4);
  select min(d) into next_mug2 from generate_series(next_mug + 1, next_mug + 7, interval '1 day') d where extract(dow from d) in (0, 2, 4);
  select max(d) into last_deir from generate_series(today - 7, today - 1, interval '1 day') d where extract(dow from d) in (6, 1, 3);
  select max(d) into last_deir2 from generate_series(last_deir - 7, last_deir - 1, interval '1 day') d where extract(dow from d) in (6, 1, 3);
  select max(d) into last_mug from generate_series(today - 7, today - 1, interval '1 day') d where extract(dow from d) in (0, 2, 4);

  insert into public.patients (full_name, phone) values ('مريضة تجريبية أولى', '+970599000101') returning id into p1;
  insert into public.patients (full_name, phone) values ('مريض تجريبي ثاني', '+970599000102') returning id into p2;
  insert into public.patients (full_name, phone) values ('مريضة تجريبية ثالثة', '+970599000103') returning id into p3;
  insert into public.patients (full_name, phone, general_notes) values ('مريض تجريبي رابع', '+970599000104', 'بيفضّل المواعيد الصبح') returning id into p4;
  insert into public.patients (full_name, phone) values ('مريضة تجريبية خامسة', '+970599000105') returning id into p5;
  insert into public.patients (full_name, phone) values ('مريض تجريبي سادس', '+970599000106') returning id into p6;

  -- coming up: two requests waiting, one proposed time, two confirmed
  insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status, patient_note) values
    (p1, deir, cleaning, nibal, (next_deir + time '09:00') at time zone 'Asia/Hebron', (next_deir + time '09:30') at time zone 'Asia/Hebron', 'requested', 'أول زيارة'),
    (p2, mug, checkup, nibal, (next_mug + time '11:00') at time zone 'Asia/Hebron', (next_mug + time '11:20') at time zone 'Asia/Hebron', 'requested', null),
    (p3, deir, whitening, nibal, (next_deir + time '12:00') at time zone 'Asia/Hebron', (next_deir + time '13:00') at time zone 'Asia/Hebron', 'confirmed', null),
    (p4, mug, fillings, nibal, (next_mug2 + time '10:00') at time zone 'Asia/Hebron', (next_mug2 + time '10:45') at time zone 'Asia/Hebron', 'confirmed', null);
  insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status,
    previous_starts_at, proposal_token_hash, proposal_expires_at) values
    (p5, deir, cleaning, nibal, (next_deir2 + time '14:00') at time zone 'Asia/Hebron', (next_deir2 + time '14:30') at time zone 'Asia/Hebron', 'proposed',
     (next_deir2 + time '10:00') at time zone 'Asia/Hebron', encode(sha256(convert_to('dev-proposal-token', 'UTF8')), 'hex'), now() + interval '24 hours');

  -- the past: two completed visits, a no-show, a cancellation
  insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status) values
    (p3, deir, fillings, nibal, (last_deir + time '10:00') at time zone 'Asia/Hebron', (last_deir + time '10:45') at time zone 'Asia/Hebron', 'completed')
    returning id into a_done1;
  insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status) values
    (p4, mug, checkup, nibal, (last_mug + time '09:00') at time zone 'Asia/Hebron', (last_mug + time '09:20') at time zone 'Asia/Hebron', 'completed')
    returning id into a_done2;
  insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status, source) values
    (p6, deir, cleaning, nibal, (last_deir2 + time '11:00') at time zone 'Asia/Hebron', (last_deir2 + time '11:30') at time zone 'Asia/Hebron', 'no_show', 'phone');
  insert into public.appointments (patient_id, clinic_id, service_id, doctor_id, starts_at, ends_at, status, cancelled_by, cancel_reason) values
    (p2, deir, cleaning, nibal, (last_deir2 + time '13:00') at time zone 'Asia/Hebron', (last_deir2 + time '13:30') at time zone 'Asia/Hebron', 'cancelled', 'patient', 'سافر');

  -- the medical file of the two completed visits (sample text only)
  insert into public.visits (patient_id, appointment_id, clinic_id, doctor_id, visit_date, diagnosis, medical_notes, treatment_plan)
    values (p3, a_done1, deir, nibal, last_deir, 'تسوّس بسيط بالضرس 36', 'ملاحظة تجريبية', 'حشوة الآن، وتلبيسة بعد شهر')
    returning id into v1;
  insert into public.visits (patient_id, appointment_id, clinic_id, doctor_id, visit_date, diagnosis, treatment_plan)
    values (p4, a_done2, mug, nibal, last_mug, 'فحص دوري', 'تنظيف بعد 6 شهور')
    returning id into v2;
  insert into public.procedures (patient_id, visit_id, service_id, tooth, description, cost, status, done_on)
    values (p3, v1, fillings, 36, 'حشوة تجميلية', 150, 'done', last_deir) returning id into pr1;
  insert into public.procedures (patient_id, visit_id, tooth, description, cost, status)
    values (p3, v1, 36, 'تلبيسة زركون', 600, 'planned');
  insert into public.procedures (patient_id, visit_id, service_id, description, cost, status, done_on)
    values (p4, v2, checkup, 'فحص شامل', 50, 'done', last_mug) returning id into pr2;

  -- money: p3 paid part of the filling (owes 50), p4 paid in full
  insert into public.payments (patient_id, clinic_id, procedure_id, amount, method, paid_at) values
    (p3, deir, pr1, 100, 'cash', (last_deir + time '11:00') at time zone 'Asia/Hebron'),
    (p4, mug, pr2, 50, 'card', (last_mug + time '09:30') at time zone 'Asia/Hebron');
  insert into public.expenses (clinic_id, category, amount, spent_at, note) values
    (deir, 'إيجار', 1200, (today - 20 + time '10:00') at time zone 'Asia/Hebron', null),
    (mug, 'إيجار', 900, (today - 18 + time '10:00') at time zone 'Asia/Hebron', null),
    (deir, 'مواد', 640, (today - 9 + time '12:00') at time zone 'Asia/Hebron', 'مواد حشوات وتعقيم'),
    (mug, 'أجهزة وصيانة', 150, (today - 2 + time '09:00') at time zone 'Asia/Hebron', 'صيانة كرسي');

  -- one published before/after case (placeholder image paths)
  insert into public.gallery_items (category, title, description, before_path, after_path, consent_confirmed, consent_note)
    values ('تبييض', 'تبييض بجلستين', 'حالة تجريبية', 'sample/whitening-before.webp', 'sample/whitening-after.webp', true, 'تجريبي');
end $$;
