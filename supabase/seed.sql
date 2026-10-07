-- Starting data (task 1.10, part 1). Runs on `supabase db reset` locally. NOT patient data.
-- Real: the two clinics and their days and hours (R-1). Sample: services (the doctor enters the real list and
-- prices from the dashboard, D-17, so prices stay hidden) and the orthodontist's visit dates (D-28).

insert into public.clinic_settings (name, phones, whatsapp, hero_title, hero_subtitle)
values ('نبال محاسنة', '{}', '', 'ابتسامة صافية،', 'في جوّ يبعث على الطمأنينة');

insert into public.clinics (slug, name, area, sort) values
  ('deir-abu-daif', 'عيادة دير أبو ضعيف', 'جنين – دير أبو ضعيف', 1),
  ('al-mughayyir', 'عيادة المغيّر', 'جنين – المغيّر', 2);

insert into public.doctors (slug, name, title, is_visiting, sort) values
  ('nibal-mahasneh', 'الدكتورة نبال محاسنة', 'طبّ وتجميل الأسنان', false, 1),
  ('orthodontist', 'أخصائية التقويم', 'تقويم الأسنان', true, 2);

insert into public.services (slug, name, category, icon, short_description, duration_min, sort) values
  ('whitening', '{"ar": "تبييض وتجميل الابتسامة"}', 'التجميل', 'sparkles', 'عناية بتناسق ابتسامتك ولون أسنانك، مع خيارات تُناقش وفق احتياجاتك للوصول إلى مظهر طبيعي.', 60, 1),
  ('cleaning', '{"ar": "تنظيف وعناية وقائية"}', 'الوقاية', 'shield-check', 'الفحص الدوري والتنظيف يساعدان على الحفاظ على صحة الأسنان واللثة واكتشاف المشكلات مبكرًا.', 30, 2),
  ('fillings-gums', '{"ar": "حشوات وعناية باللثة"}', 'العلاج', 'heart', 'العناية بالتسوّس ومشكلات اللثة تبدأ بفحص دقيق، ثم خطة علاجية تناسب حالة أسنانك.', 45, 3),
  ('root-canal', '{"ar": "علاج العصب"}', 'العلاج', 'activity', 'علاج دقيق يحافظ على السنّ الطبيعي ويخفّف الألم، بخطوات واضحة ومريحة.', 60, 4),
  ('crowns-bridges', '{"ar": "التلبيس والجسور"}', 'التجميل', 'crown', 'تعويض الأسنان المتضرّرة أو المفقودة بمظهر طبيعي ووظيفة مريحة.', 60, 5),
  ('checkup', '{"ar": "الفحص والاستشارة"}', 'الوقاية', 'stethoscope', 'فحص شامل للأسنان واللثة، ومناقشة الخيارات المناسبة لك قبل أي علاج.', 20, 6),
  ('orthodontics', '{"ar": "تقويم الأسنان"}', 'التقويم', 'smile-plus', 'تقويم لتنظيم الأسنان وتحسين الإطباق، مع أخصائية التقويم في أيام زيارتها للعيادة.', 30, 7),
  ('skin-boosters', '{"ar": "إبر النضارة"}', 'تجميل الوجه', 'syringe', 'جلسات لنضارة البشرة وترطيبها، بعد تقييم بسيط لاحتياجاتك.', 30, 8);

-- Every service at both clinics, except root canal (Deir Abu Daif) and skin boosters (Deir Abu Daif) as samples.
insert into public.clinic_services (clinic_id, service_id)
select c.id, s.id from public.clinics c cross join public.services s
where not (s.slug in ('root-canal', 'skin-boosters') and c.slug = 'al-mughayyir');

-- Dr. Nibal does everything except orthodontics; the orthodontist does orthodontics.
insert into public.doctor_services (doctor_id, service_id)
select d.id, s.id from public.doctors d cross join public.services s
where (d.slug = 'nibal-mahasneh' and s.slug <> 'orthodontics') or (d.slug = 'orthodontist' and s.slug = 'orthodontics');

-- R-1: Deir Abu Daif Sat (6), Mon (1), Wed (3); Al-Mughayyir Sun (0), Tue (2), Thu (4); 9:00–16:00.
insert into public.working_hours (clinic_id, doctor_id, weekday, starts, ends)
select c.id, d.id, w.day, '09:00', '16:00'
from public.clinics c
join public.doctors d on d.slug = 'nibal-mahasneh'
join (values ('deir-abu-daif', 6), ('deir-abu-daif', 1), ('deir-abu-daif', 3),
             ('al-mughayyir', 0), ('al-mughayyir', 2), ('al-mughayyir', 4)) as w (clinic, day) on w.clinic = c.slug;

-- Sample visit dates for the orthodontist: the next three Thursdays, alternating clinics (D-28).
insert into public.doctor_sessions (doctor_id, clinic_id, date, starts, ends)
select d.id, c.id, next_thu + (7 * n), '10:00', '15:00'
from public.doctors d,
     generate_series(0, 2) as n,
     lateral (select (now() at time zone 'Asia/Hebron')::date
                     + ((4 - extract(dow from (now() at time zone 'Asia/Hebron'))::int + 7) % 7) as next_thu) t,
     lateral (select id from public.clinics where slug = case when n % 2 = 0 then 'al-mughayyir' else 'deir-abu-daif' end) c
where d.slug = 'orthodontist';
