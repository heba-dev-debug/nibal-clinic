# خطة الباك إند (A)

مسؤولية A: **قاعدة البيانات، السيرفر، منطق لوحة التحكم وصلاحياتها، الإشعارات، والنشر.** المهام مرتبة حسب **اللي بيستناه B**، عشان ما يعلق أبدًا. النطاق الكامل بـ [REQUIREMENTS.md](REQUIREMENTS.md).

> الخطة الموازية: [FRONTEND.md](FRONTEND.md). الأسابيع نفسها بالملفين.
>
> **القاعدة الذهبية: ما حدا بيوقف.** A بيسلّم **العقد (types + stubs) قبل التنفيذ**، و B بيشتغل عليه. و A ما بيستنى العيادة: في بيانات تجريبية. شوف "جدول البدائل" بـ [CONTRIBUTING.md](CONTRIBUTING.md#القاعدة-الذهبية-ما-حدا-بيوقف).
>
> **كيف بتمشي كل مهمة (من الـ Issue للدمج):** [CONTRIBUTING.md › دورة حياة المهمة](CONTRIBUTING.md#دورة-حياة-المهمة-خطوة-بخطوة).

---

## 1. دور A باختصار

### الملفات
```
supabase/                 migrations، seed، الاختبارات
lib/supabase/             الاتصال (client، server، admin)
lib/queries/              العقد: جلب البيانات (والـ admin/ للوحة)
lib/actions/              العقد: الحجز والحسابات (والـ admin/ للوحة)
lib/auth/                 getStaff()، requirePermission() (D-27)
lib/notify/               الإشعارات: Web Push للدكتورة، ونصوص رسائل واتساب للمريض (D-26)
lib/database.types.ts     مولّد: npx supabase gen types …
components/PhoneInput.tsx خانة الموبايل مع المقدّمة (D-15)
middleware.ts             تحديث الجلسة، وحماية /admin
app/admin/                صفحات لوحة التحكم (الربط والصلاحيات). المكوّنات من B (components/admin/)
app/dev/                  صفحات فحص للتطوير
.env.example، Cloudflare، .github/workflows/
```

### المسؤوليات الدائمة
| متى | شو |
|---|---|
| كل تغيير بقاعدة البيانات | migration + `npm run test:db` + توليد الأنواع + تحديث `DATABASE.md` |
| كل تغيير بـ `lib/queries` أو `lib/actions` | label **`contract-change`** على الـ PR، وسطر بالوصف "شو تغيّر لـ B" |
| كل Server Action أو query للوحة التحكم | أول سطر فيها: `requirePermission("…")` (D-27)، والـ RLS كمان |
| كل فتح أو تعديل لملف طبي | سطر بـ `medical_access_log` (D-13) |
| كل إجراء على موعد | يرجع `patientMessage` لزر واتساب (D-26) |
| B فتح Issue بـ `needs-backend` | الرد خلال يوم: متى، أو اقتراح بديل |
| B فتح PR | المراجعة خلال يوم |
| أول يوم لـ B | الدعوة، والرابط والمفتاح **العام** بس (السري عند A)، وجلسة 30 دقيقة |
| بيانات التطوير | `dev_sample_data.sql` محدّث: العيادتين، خدمات، أوقات فاضية، مرضى ومعاينات ودفعات **وهمية** |
| الأسرار | ما بتنحط بالـ repo (ولا مفاتيح VAPID). وإذا تسرّبت: بتتبدّل فورًا |
| بيانات المرضى | ما في بيانات مرضى حقيقية برّا الإنتاج. الملف الطبي بـ RLS، والنسخ الاحتياطية مشفّرة |

---

## 2. العقد مع B

**الفكرة:** A بيكتب **الأنواع والتوقيعات** أول، وكل دالة مش جاهزة بترجع `not_implemented` برسالة عربية. B بيبني الصفحات عليها، و A بيبدّل الداخل بالحقيقي بعدين بدون ما يتغيّر إشي عند B.

**الأشكال الكاملة** (موقع المريض ولوحة التحكم) و `ActionResult` و `BookAppointmentInput` بـ [DATABASE.md](DATABASE.md#أشكال-البيانات-libqueriestypests-مقترح). **B بيبني الـ mocks عليها من أول يوم**، فبتنتسخ زي ما هي لـ `lib/queries/types.ts` و `lib/actions/types.ts`، وأي تغيير فيها = `contract-change`. (طلب B المفتوح: #80.)

| الدالة | الملف | الحقيقي بأسبوع | الحالة |
|---|---|---|---|
| `getSettings`، **`getClinics`**، `getServices`، `getService`، `getDoctors`، `getFaqs` | `lib/queries/` | 1 | ⬜ |
| `getViewer()` (زائر، مريض، أو موظف بصلاحياته) | `lib/queries/` | 1 | ⬜ |
| `PhoneInput` (D-15) | `components/PhoneInput.tsx` | 1 | ⬜ |
| `getAvailableSlots`، `getOpenDays` (بـ `clinicId`) | `lib/queries/booking.ts` | 2 | ⬜ |
| `bookAppointment` | `lib/actions/booking.ts` | 2 | ⬜ |
| **`getProposal`، `respondToProposal`** | `lib/queries/`، `lib/actions/` | 3 | ⬜ |
| `signUp`، `signIn`، `signOut`، `requestPasswordReset`، `updatePassword` (D-35) | `lib/actions/account.ts` | 3 | ✅ |
| `getMyAppointments`، `cancelMyAppointment` | `lib/queries/`، `lib/actions/` | 3 | ⬜ |
| **أنواع لوحة التحكم + stubs** (`getDashboard`، `getAppointments`، `getPatientFile`، `getFinance`…) | `lib/queries/admin/`، `lib/actions/admin/` | 4 | ⬜ |

> ✅ **العقد (موقع المريض) جاهز بالكود** (PR لـ 1.12): الأنواع والتوقيعات بـ `lib/queries` و `lib/actions`، وبترجع بيانات تجريبية من `lib/queries/mock-source.ts` لحد ما تجهز كل جدول. **شغلك بكل مهمة:** بدّلي جوّا الدالة بالاستعلام الحقيقي، وشيلي سطرها من `mock-source.ts`.

صفحة **`/dev/booking`** فيها مثال كامل بيجرّب فيه B الحجز قبل ما تجهز صفحته: بيختار عيادة وخدمة ويوم، بيشوف الأوقات الفاضية، وبيحجز.

---

## 3. الأسابيع (بالتوازي مع B)

### الأسبوع 1: B ما يعلق
| # | المهمة | ليش هلأ | الحالة |
|---|---|---|---|
| 0.1-0.4، 0.6-0.9 | الـ repo، Supabase، Next.js، الاتصال، CLI، Cloudflare، Labels و Issues | | ✅ |
| 0.10 | `ci.yml`: lint، types، اختبارات القاعدة، build | كل PR بيتفحص لحاله | ⬜ |
| 0.11 | صفحات الخطأ (`app/error.tsx`، `app/global-error.tsx`) + رسالة واضحة إذا المفاتيح ناقصة | الموقع ما بيوقع بشاشة إنجليزية | ⬜ |
| 1.1 | `clinic_settings`، **`clinics`**، `services` (الفئة والأيقونة)، **`clinic_services`**، `doctors`، `doctor_services` | | ⬜ |
| 1.2 | `working_hours` و `time_off` **لكل عيادة** | | ⬜ |
| 1.3 | `patients`، `appointments` (مع `clinic_id` وحالة `proposed`)، `appointment_events` | | ⬜ |
| 1.8 | `faqs`، `staff` بالأدوار والصلاحيات (D-27) | | ⬜ |
| 1.9 | RLS (الجدول بـ DATABASE.md) و `has_permission()` | الأمان من أول يوم | ⬜ |
| 1.10 | `seed.sql`: **العيادتين بدوامهم الحقيقي** (R-1)، خدمات تجريبية بفئات، و `dev_sample_data.sql` | B بيشوف بيانات | ⬜ |
| 1.11 | توليد `lib/database.types.ts` | | ⬜ |
| 1.12 | **العقد** (موقع المريض) + القراءة حقيقية + `PhoneInput` + `/dev/booking`. **بيراجعه B** | B بيبني الصفحات والحجز | ⬜ |

### الأسبوع 2: الحجز الحقيقي
| # | المهمة | B بيستخدمه | الحالة |
|---|---|---|---|
| 1.4 | `EXCLUDE` constraint على الطبيب (D-31)، والحالات اللي بتمسك الوقت فيها `proposed` | — | ⬜ |
| 1.5 | `get_available_slots()` لعيادة وخدمة ويوم، مع اختبارات الأيام المسكّرة والإجازة والتوقيت الصيفي | اختيار اليوم والساعة | ⬜ |
| 1.6 | `book_appointment()`: بتعيد كل الفحوصات (D-30)، والحد لكل رقم (D-32)، والحالة `requested` دايمًا | — | ⬜ |
| 3.4 | `bookAppointment()`: validation ← `book_appointment()` ← ترجمة الأخطاء لعربي ← Web Push للدكتورة | زر التأكيد | ⬜ |
| 1.7 | `set_appointment_status()`، `propose_new_time()`، `respond_to_proposal()` + السجل | الرد على الاقتراح، واللوحة | ⬜ |
| 1.13 | اختبارات `npm run test:db` (القائمة بـ DATABASE.md) | — | ⬜ |

### الأسبوع 3: الإشعارات والحسابات
| # | المهمة | ملاحظات | الحالة |
|---|---|---|---|
| 3.6 | **Web Push للدكتورة** بكل طلب جديد (القسم 4): `lib/notify/push.ts`، service worker، `push_subscriptions`، وزر التفعيل باللوحة | | ✅ |
| 3.7 | **رسائل المريض الجاهزة** (`lib/notify/messages.ts`) و `patientMessage` بكل إجراء، و `markPatientNotified()` | الرسالة لكل حدث | ✅ |
| 3.8 | `getProposal(token)` و `respondToProposal()` حقيقيين، و`pg_cron` لانتهاء المهلة | B بيربط صفحة الرد | ⬜ |
| 3.9 | رابط الموعد الخاص (D-33): `access_token_hash`، `getAppointmentByToken`، `cancelByToken`، والرابط بكل `patientMessage` | B بيربط `/a/[token]` | ⬜ |
| 4.1 | الحسابات: `signUp`، `signIn`، `signOut`، نسيت كلمة السر (D-35). الرابط بيرجع على `/auth/callback` | B بيعمل صفحة `/account/new-password` و زر الخروج | ✅ |
| — | `getMyAppointments()` (فيها `proposed`)، `cancelMyAppointment()` | صفحة مواعيدي | ⬜ |
| 5.1 | حماية `/admin`: `middleware.ts` (الزائر ← الدخول)، `requirePermission()`، و RLS | أول حساب (المالكة): `npm run staff:owner -- --email … --name "…"`. الخروج: `/admin/logout` | ✅ |

### الأسبوع 4: عقد لوحة التحكم (B بيبلّش الشكل)
| # | المهمة | الحالة |
|---|---|---|
| 1.14 | `visits`، `procedures`، `medical_access_log` + RLS بـ `medical` + اختبارات | ⬜ |
| 1.15 | `payments`، `expenses`، view `patient_balances` + RLS بـ `finance` + اختبارات | ⬜ |
| — | **أنواع اللوحة و stubs** بـ `lib/queries/admin/` و `lib/actions/admin/` (`contract-change`)، و `dev_sample_data.sql` فيه معاينات ودفعات وهمية | ⬜ |

### الأسبوع 5-8: لوحة التحكم
**التقسيم:** B بيبني المكوّنات (`components/admin/`) على mocks، و A بيبني الصفحات (`app/admin/`) والربط والصلاحيات. **المرجع:** `design/admin.html` (─1.4). كل صفحة فيها التبديل بين العيادتين أو "الكل".

| # | المهمة | الصلاحية | الحالة |
|---|---|---|---|
| 5.2 | الرئيسية: مواعيد اليوم، طلبات جديدة، عدد المرضى، القادمة، المستحق | `appointments` (+`finance`) | ⬜ |
| 5.3 | الطلبات والتقويم: قبول، رفض، اقتراح وقت، وتغيير الحالة | `appointments` | ⬜ |
| 5.4 | موعد يدوي، تغيير موعد، حذف | `appointments` | ⬜ |
| 5.8 | المرضى: قائمة وبحث والمتبقي | `patients` | ⬜ |
| 5.11 | ملف المريض: البيانات، الزيارات، **المعاينة** (التشخيص، الملاحظات، الخطة)، الإجراءات | `medical` | ⬜ |
| 5.12 | المدفوعات: تسجيل دفعة، المدفوع والمتبقي | `finance` | ⬜ |
| 5.13 | المصاريف والملخص المالي لكل عيادة وشهر | `finance` | ⬜ |
| 5.5 | الخدمات والأسعار (وبأي عيادة) | `settings` | ⬜ |
| 5.6 | الأطباء | `settings` | ⬜ |
| 5.7 | العيادتين والدوام والإجازات | `settings` | ⬜ |
| 5.9 | المحتوى: نصوص الواجهة والأسئلة الشائعة | `settings` | ⬜ |
| 5.10 | الإعدادات: رقم إشعارات الدكتورة، أقل مدة، أبعد يوم، مهلة الاقتراح | `settings` | ⬜ |
| 5.14 | الموظفين والصلاحيات | `owner` | ⬜ |
| 5.15 | أطباء زائرين و `doctor_sessions` (D-28)، والأوقات الفاضية لخدماتهم من الجلسات | `settings` | ⬜ |
| 5.16 | `createManualAppointment` مع إنشاء المريض، وحالة "حاضر الآن" | `appointments` | ⬜ |
| 5.17 | `closeTime` + `getAffectedAppointments` + `announcements` (D-29) | `settings` | ⬜ |
| 5.18 | `getToday` و `completeWithPayment` | `appointments` (+`finance`) | ⬜ |
| 5.19 | `getTomorrowReminders` و `markReminded` (`reminded_at`) | `appointments` | ⬜ |
| 5.20 | `site_content` و `getSiteContent` و `saveSiteContent` (والموقع بيقرأ منهم) | `settings` | ⬜ |
| 5.21 | `getDebtors` و `getCashbox` | `finance` | ⬜ |
| 5.22 | `searchAdmin(q)` | `patients` | ⬜ |
| 5.23 | `gallery_items` + bucket `gallery` (قراءة للكل، كتابة للموظفين) + `getGallery` و `saveGalleryItem` (الموافقة إجبارية بالقاعدة)، و `revalidatePath("/cases")` | `settings` | ⬜ |
| 6.1-6.2 | رفع الصور: ضغط WebP بالمتصفح، bucket للصور (قراءة للكل، كتابة للموظفين) | `settings` | ⬜ |

### الأسبوع 9-10: الإطلاق
| # | المهمة | الحالة |
|---|---|---|
| 7.0 | أول نشر على Cloudflare، و `SUPABASE_SECRET_KEY` و `VAPID_PRIVATE_KEY` على الـ Worker (D-09) | ✅ |
| 7.1 | مسح المواعيد والمرضى والدفعات التجريبية، ونقل الحسابات للعيادة (D-06، D-07) | ⬜ |
| 7.2 | الدكتورة بتدخّل الخدمات والأسعار والمدد من اللوحة (D-17)، و A بيساعد | ⬜ |
| 7.3 | الدومين + HTTPS | ⬜ |
| 7.4 | نسخة احتياطية يومية مشفّرة + تجربة استرجاع (فيها ملفات طبية) | ✅ |
| 7.6 | اختبار كامل مع B (LAUNCH.md) | ⬜ |
| 7.8 | تدريب الدكتورة والاستقبال | ⬜ |

---

## 4. الإشعارات (D-26)

**القرار:** مجاني، بدون WhatsApp API. للدكتورة **Web Push**، وللمريض **زر واتساب برسالة جاهزة** بتبعته الدكتورة بكبسة.

### للدكتورة: Web Push (مهمة 3.6)
- `lib/notify/push.ts` (مكتبة `web-push`)، `public/admin-sw.js` (service worker للوحة)، جدول `push_subscriptions`، ومفاتيح `VAPID_PUBLIC_KEY` و `VAPID_PRIVATE_KEY` (السري على Cloudflare بس).
- باللوحة زر "فعّل الإشعارات على هذا الجهاز". على آيفون بيظهر بس بعد "إضافة للشاشة الرئيسية" (`app/admin/manifest.ts`).
- بينبعت بعد `bookAppointment` بـ `after()`، فما بيأخّر المريض. إذا فشل، الحجز ما بيخرب، والطلب بيضل ظاهر بـ "طلبات جديدة".
- النص: **لديك حجز جديد – المريض: _، الهاتف: _، العيادة: _، الموعد: _، الخدمة: _. يرجى مراجعة الطلب من لوحة التحكم.** والكبسة بتفتح `/admin/requests/<id>`.

### للمريض: زر واتساب (مهمة 3.7)
كل إجراء على موعد بيرجع `patientMessage: { phone, text }`، واللوحة بتفتح `https://wa.me/<phone>?text=<text>` من واتساب الدكتورة. بعد الإرسال: `markPatientNotified(id)`، والمواعيد اللي `patient_notified_at` فيها أقدم من آخر تغيير بتطلع بعلامة "لسا ما انبعت".

| الحدث | الرسالة الجاهزة |
|---|---|
| قبول | مرحبًا _، تمّ تأكيد موعدك في عيادة _ يوم _ الساعة _. نراك قريبًا. |
| رفض | مرحبًا _، نعتذر، لم نتمكّن من تأكيد موعدك يوم _. يسعدنا اختيار وقت آخر: _رابط الحجز_ |
| وقت مقترح | مرحبًا _، نقترح موعدًا بديلًا في عيادة _ يوم _ الساعة _. للموافقة أو طلب وقت آخر: _رابط_ |
| تغيير | مرحبًا _، تمّ تغيير موعدك إلى _ في عيادة _. |
| إلغاء من العيادة | مرحبًا _، نعتذر، تمّ إلغاء موعدك يوم _. للتواصل: _ |

- **كل رسالة للمريض بتنتهي بسطر "تفاصيل موعدك: https://…/a/<token>"** (D-33).
- **إلغاء من العيادة** فيه السبب إذا انكتب (D-34). و**الحذف** (للغلط) ما إله رسالة.
- النصوص بـ `lib/notify/messages.ts` (دالة لكل حدث)، فبتتعدّل بمكان واحد.
- **ما في** أي معلومة طبية بالإشعار ولا بالرسالة.
- **بعدين (8.1):** إذا العيادة بدها إرسال تلقائي، نفس `messages.ts` بيروح لـ WhatsApp Cloud API.

---

## 5. نقاط التسليم لـ B (نفس الجدول بـ FRONTEND.md)

| متى | A بيسلّم | كيف |
|---|---|---|
| أول يوم | الـ repo والمفتاح العام والجلسة | رسالة خاصة للمفاتيح |
| آخر أسبوع 1 | العقد (مع `getClinics()`) + القراءة حقيقية + `PhoneInput` | PR بـ `contract-change` |
| آخر أسبوع 2 | `getAvailableSlots()` و `bookAppointment()` حقيقيين (لكل عيادة) | PR بـ `contract-change` |
| آخر أسبوع 3 | الحسابات، `getMyAppointments()`، و `respondToProposal()` | PR بـ `contract-change` |
| أسبوع 4 | أنواع لوحة التحكم و stubs | PR بـ `contract-change` |
| أسبوع 5-8 | المنطق والصلاحيات لكل صفحة باللوحة | PR لكل صفحة |
| أسبوع 9-10 | الصور الحقيقية | من لوحة التحكم |

**إذا A تأخر:** بيحكي بدري، وبيخلّي الـ stub يرجع `not_implemented` برسالة واضحة، عشان B يكمّل.

---

## 6. إذا A هو اللي بيستنى
| بيستنى | البديل |
|---|---|
| الخدمات والأسعار | **ما في انتظار** (D-17): خدمات تجريبية بـ `seed.sql` بالفئات الثلاث، `price_from = null` و `show_price = false`، والدكتورة بتدخّل الحقيقي من 5.5 |
| عناوين العيادتين والخريطة | `address` و `map_url` فاضيين، والواجهة بتخفيهم |
| سياسة الإلغاء ومهلة الاقتراح | `cancel_before_hours = 24`، `proposal_hold_hours = 24` (🟡) |
| الموظفين وصلاحياتهم | حساب `owner` للدكتورة بس، والباقي بيتضاف من 5.14 |
| مراجعة B لـ PR | بيكمّل على فرع جديد. وإذا مر يومين والتغيير مش بالقاعدة أو العقد أو الأمان، بيدمج وبيكتب "راجعه بعدين" |
| قرار من العيادة | أبسط خيار، و🟡 بـ `DECISIONS.md` |

## 7. شو بيستنى A من B
- مراجعة PRs تبع A خلال يوم (خصوصًا `contract-change`).
- Issues بـ `needs-backend` لما ينقص B إشي، بدل ما يكتب استعلامات بنفسه.
- **مكوّنات لوحة التحكم** (`components/admin/`) على mocks بنفس الأنواع، من أسبوع 5.

## 8. بيستنى من العيادة ⏳
إيميل حساب الدكتورة (7.1) والدومين (7.3). الباقي وصل (11/10). القائمة الكاملة بـ [PLAN.md](PLAN.md#-بنستنى-من-العيادة).

## 9. النسخة الاحتياطية (7.4، D-36)

### أخذ نسخة
**Actions** ← **Backup** ← **Run workflow** (من `main`). بعد تقريبًا 5 دقائق: ✅ يعني النسخة انحفظت **ونجحت تجربة استرجاعها**. تحت **Artifacts** بتلاقي `nibal-clinic-db-<التاريخ>` (بتضل 30 يوم).

### المفتاح
- **العام** بـ `.github/backup-public-key.asc`: بيشفّر بس، عادي يكون على GitHub.
- **الخاص** (`nibal-clinic-backup-private.asc`) + كلمة السر: مش على GitHub ولا بأي محادثة. نسخة على فلاشة ونسخة بمكان ثاني آمن. بدونهم النسخ ما بتنفتح.

### فتح نسخة (بـ Git Bash)
```bash
gpg --import nibal-clinic-backup-private.asc
```
(مرة وحدة على الجهاز.) بعدين بعد تنزيل الـ Artifact وفك الـ zip:
```bash
gpg --output backup.tar.gz --decrypt nibal-clinic-db-<التاريخ>.tar.gz.gpg
```
```bash
mkdir backup && tar -xzf backup.tar.gz -C backup
```
جوّا: `data.sql` (البيانات)، `schema.sql` و `roles.sql`، `counts.txt` (عدد الأسطر)، و `commit.txt` (أي نسخة من الكود).

### الاسترجاع (لو صارت مصيبة)
1. مشروع Supabase جديد، أو نفس المشروع بعد ما ينمسح.
2. `git checkout <commit.txt>` و `supabase link`، وبعدين `supabase db push` (الجداول من الـ migrations).
3. مسح السطرين اللي بتعملهم الـ migrations، وبعدين البيانات:
   ```bash
   psql "<رابط القاعدة>" -c "set session_replication_role = replica; delete from public.site_content; delete from storage.buckets;"
   ```
   ```bash
   psql "<رابط القاعدة>" --single-transaction -v ON_ERROR_STOP=1 -f backup/data.sql
   ```
4. المفاتيح الجديدة على Cloudflare و GitHub (7.0)، وصور المعرض بترجع ترتفع من اللوحة.

نفس هاي الخطوات بتصير بـ `backup.yml` مع كل نسخة ("Restore check").
