# خطة الباك إند (A)

مسؤولية A: **قاعدة البيانات، السيرفر، لوحة التحكم، والنشر.** المهام مرتبة حسب **اللي بيستناه B**، عشان ما يعلق أبدًا.

> ⚠️ **وصلت المتطلبات الكاملة ([REQUIREMENTS.md](REQUIREMENTS.md)).** الخطة تحت لسا ما اتحدّثت إلها: عيادتين (D-25)، قبول/رفض/اقتراح وقت (D-10)، إشعارات واتساب (D-26)، ملف المريض (D-13)، المالية (D-12)، والصلاحيات (D-27). المهام الجديدة بـ [PLAN.md](PLAN.md) (1.14، 1.15، 3.7، 3.8، 5.11 لـ 5.14). A بيحدّث هاد الملف.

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
lib/queries/              العقد: جلب البيانات للواجهة
lib/actions/              العقد: الحجز والتسجيل (Server Actions)
lib/database.types.ts     مولّد: npx supabase gen types …
lib/push/                 إشعار الحجز الجديد للعيادة
components/PhoneInput.tsx خانة الموبايل مع المقدّمة (D-15)
middleware.ts             تحديث الجلسة، وحماية /admin
app/admin/                لوحة التحكم
app/dev/                  صفحات فحص للتطوير
.env.example، Cloudflare، .github/workflows/
```

### المسؤوليات الدائمة
| متى | شو |
|---|---|
| كل تغيير بقاعدة البيانات | migration + `npm run test:db` + توليد الأنواع + تحديث `DATABASE.md` |
| كل تغيير بـ `lib/queries` أو `lib/actions` | label **`contract-change`** على الـ PR، وسطر بالوصف "شو تغيّر لـ B" |
| كل Server Action للوحة التحكم | أول سطر فيها: `getStaff()` |
| B فتح Issue بـ `needs-backend` | الرد خلال يوم: متى، أو اقتراح بديل |
| B فتح PR | المراجعة خلال يوم |
| أول يوم لـ B | الدعوة، والرابط والمفتاح **العام** بس (السري عند A)، وجلسة 30 دقيقة |
| بيانات التطوير | `dev_sample_data.sql` محدّث، عشان B دايمًا يشوف خدمات وأوقات فاضية |
| الأسرار | ما بتنحط بالـ repo. وإذا تسرّبت: بتتبدّل فورًا |
| بيانات المرضى | ما في بيانات مرضى حقيقية برّا الإنتاج، وما في ملفات طبية (D-13) |

---

## 2. العقد مع B (بيتسلّم أسبوع 1)

**الفكرة:** A بيكتب **الأنواع والتوقيعات** أول، وكل دالة مش جاهزة بترجع `not_implemented` برسالة عربية. B بيبني الصفحات عليها، و A بيبدّل الداخل بالحقيقي بعدين بدون ما يتغيّر إشي عند B. التفاصيل الكاملة بـ [DATABASE.md](DATABASE.md).

```ts
// lib/actions/types.ts
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ActionErrorCode; message: string } }; // message بالعربي، جاهز للعرض

export type ActionErrorCode =
  | "not_implemented" | "invalid_input" | "invalid_phone"
  | "slot_taken" | "outside_hours" | "too_soon" | "too_far" | "rate_limited"
  | "phone_taken" | "wrong_credentials" | "unknown";

export type BookAppointmentInput = {
  serviceId: string;
  doctorId?: string;       // إذا ما اختار، السيرفر بيختار طبيب فاضي
  startsAt: string;        // ISO، من getAvailableSlots
  patient: { name: string; phone: string; note?: string }; // phone مع المقدّمة (D-15)
};

export type BookAppointmentResult = {
  number: number;          // رقم الموعد للعرض
  startsAt: string;
  status: "requested" | "confirmed"; // حسب D-10
};
```

أشكال القراءة (`ClinicSettings`، `ServiceCard`، `Slot`، `MyAppointment`…) مكتوبة كاملة بـ [DATABASE.md](DATABASE.md#أشكال-البيانات-libqueriestypests-مقترح). **B بيبني الـ mocks عليها من أول يوم**، فبتنتسخ زي ما هي لـ `lib/queries/types.ts`، وأي تغيير فيها = `contract-change`.

| الدالة | الملف | الحقيقي بأسبوع | الحالة |
|---|---|---|---|
| `getSettings`، `getServices`، `getService`، `getDoctors`، `getDoctor` | `lib/queries/` | 1 | ⬜ |
| `getGallery`، `getTestimonials`، `getFaqs` | `lib/queries/` | 1 | ⬜ |
| `getViewer()` (زائر، مريض، أو موظف) | `lib/queries/` | 1 | ⬜ |
| `PhoneInput` (D-15) | `components/PhoneInput.tsx` | 1 | ⬜ |
| `getAvailableSlots`، `getOpenDays` | `lib/queries/booking.ts` | 2 | ⬜ |
| `bookAppointment` | `lib/actions/booking.ts` | 2 | ⬜ |
| `signUp`، `signIn`، `signOut`، `requestPasswordReset`، `updatePassword` | `lib/actions/auth.ts` | 3 | ⬜ |
| `getMyAppointments`، `cancelMyAppointment`، `getMyProfile` | `lib/queries/`، `lib/actions/` | 3 | ⬜ |

صفحة **`/dev/booking`** فيها مثال كامل بيجرّب فيه B الحجز قبل ما تجهز صفحته: بيختار خدمة ويوم، بيشوف الأوقات الفاضية، وبيحجز.

---

## 3. الأسابيع (بالتوازي مع B)

### الأسبوع 1: B ما يعلق
| # | المهمة | ليش هلأ | الحالة |
|---|---|---|---|
| 0.1 | repo **Private** على GitHub ورفع المجلد (بدون `private/`) | كل إشي بيبلّش منه | ✅ |
| 0.2 | إضافة B على الـ repo، وتعبئة `.github/CODEOWNERS` | B بيبلّش | ✅ |
| 0.3 | مشروع Supabase بـ **Frankfurt** (D-02). الانتباه للمنطقة وقت الإنشاء | | ✅ |
| 0.4 | مشروع Next.js 16 (TypeScript، App Router، Tailwind v4، ESLint)، عربي RTL، وصفحة مؤقتة | B بيبني عليه | ✅ |
| 0.6 | `lib/supabase/` (client، server، admin)، `middleware.ts`، `.env.example` | | ✅ |
| 0.7 | Supabase CLI: `supabase init` و `supabase link` | migrations من الجهاز | ✅ |
| 0.8 | Cloudflare Workers + OpenNext: الإعداد و `deploy.yml` (يدوي). النشر نفسه بمهمة 7.0 (D-09) | جاهز للإطلاق | ✅ |
| 0.9 | Labels + Issue لكل مهمة + GitHub Project (مع B) | التنظيم | ✅ |
| 0.10 | `ci.yml`: lint، types، اختبارات القاعدة، build | كل PR بيتفحص لحاله | ⬜ |
| 0.11 | صفحات الخطأ (`app/error.tsx`، `app/global-error.tsx`) + `lib/supabase/env.ts` (رسالة واضحة إذا المفاتيح ناقصة) | الموقع ما بيوقع بشاشة إنجليزية | ⬜ |
| 1.1-1.3 | الجداول: العيادة والخدمات والأطباء، الدوام والإجازات، المرضى والمواعيد | | ⬜ |
| 1.8 | `gallery_items`، `testimonials`، `faqs`، `staff` | | ⬜ |
| 1.9 | RLS | الأمان من أول يوم | ⬜ |
| 1.10 | `seed.sql` (خدمات ودوام **تجريبي**) و `dev_sample_data.sql` | B بيشوف بيانات | ⬜ |
| 1.11 | توليد `lib/database.types.ts` | | ⬜ |
| 1.12 | **العقد كامل** (`lib/queries`، `lib/actions`، الأنواع) + القراءة حقيقية + `PhoneInput` + `/dev/booking`. **بيراجعه B** | B بيبني الصفحات والحجز | ⬜ |

### الأسبوع 2: الحجز الحقيقي
| # | المهمة | B بيستخدمه | الحالة |
|---|---|---|---|
| 1.4 | `EXCLUDE` constraint: منع الحجز المزدوج (D-31) | — | ⬜ |
| 1.5 | `get_available_slots()` مع اختبارات الدوام والإجازة والتوقيت الصيفي (`Asia/Hebron`) | اختيار اليوم والساعة | ⬜ |
| 1.6 | `book_appointment()`: بتعيد كل الفحوصات (D-30)، والحد لكل رقم (D-32) | — | ⬜ |
| 3.4 | `bookAppointment()`: validation ← `book_appointment()` ← ترجمة الأخطاء لعربي | زر التأكيد | ⬜ |
| 1.7 | `set_appointment_status()`: الانتقالات المسموحة بس + السجل | لوحة التحكم | ⬜ |
| 1.13 | اختبارات `npm run test:db`: الصلاحيات، الأوقات الفاضية، الحجز المزدوج، الحد لكل رقم | — | ⬜ |

### الأسبوع 3: الإشعار وتسجيل الدخول
| # | المهمة | ملاحظات | الحالة |
|---|---|---|---|
| 3.6 | إشعار حجز جديد للعيادة: Web Push (`lib/push/send.ts`، `public/admin-sw.js`، جدول `push_subscriptions`). بينبعت بعد `bookAppointment` بـ `after()` فما بيأخّر المريض. مفاتيح `VAPID_*` بـ `.env.local` و Cloudflare | | ⬜ |
| 4.1 | الحسابات بالموبايل وكلمة السر: `signUp`، `signIn`، `signOut`، نسيت كلمة السر + `/dev/auth` | B بيربط أسبوع 4 | ⬜ |
| — | `getMyAppointments()`، `cancelMyAppointment()` (حسب `cancel_before_hours`) | صفحة مواعيدي | ⬜ |
| 5.1 | حماية `/admin`: `middleware.ts` (الزائر ← صفحة الدخول)، `requireStaff()` بـ `app/admin/layout.tsx` (المريض ← 404)، و RLS | | ⬜ |

### الأسبوع 4-5: لوحة التحكم
**المرجع:** `design/admin.html` (مهمة ─1.4). كل الكتابة بـ Server Actions بـ `lib/actions/admin/*`.

| # | المهمة | الحالة |
|---|---|---|
| 5.2 | الرئيسية: **مواعيد اليوم** بالترتيب، الجديدة بانتظار التأكيد، وأرقام بسيطة | ⬜ |
| 5.3 | المواعيد: عرض يوم/أسبوع، فلترة بالطبيب والحالة، تفاصيل، تغيير الحالة | ⬜ |
| 3.7 | لما العيادة تأكّد: زر واتساب برسالة التأكيد جاهزة للمريض | ⬜ |
| 5.4 | موعد يدوي (للي بيحجز بالتلفون)، وتغيير موعد لوقت ثاني | ⬜ |
| 5.5 | الخدمات: إضافة وتعديل (الاسم، المدة، السعر، ظاهر/مخفي، الترتيب) | ⬜ |
| 5.6 | الأطباء: المعلومات والصورة والخدمات (D-20: طبيبة وحدة بالبداية) | ⬜ |
| 5.7 | الدوام والإجازات: ساعات كل يوم، وأيام العطل | ⬜ |
| 5.8 | المرضى: سطر لكل رقم، عدد المواعيد، آخر زيارة، "ما إجا" كم مرة، بحث وواتساب | ⬜ |
| 5.9 | المحتوى: نصوص الواجهة، قبل وبعد (مع الموافقة D-19)، آراء المرضى، الأسئلة الشائعة | ⬜ |
| 5.10 | الإعدادات: معلومات العيادة، طريقة الحجز (D-10)، أقل مدة قبل الموعد، أبعد يوم للحجز | ⬜ |
| 6.1-6.2 | رفع الصور: من الكاميرا أو الملفات، ضغط WebP بالمتصفح، bucket للصور (قراءة للكل، كتابة للموظفين) | ⬜ |

### الأسبوع 5-6: الإطلاق
| # | المهمة | الحالة |
|---|---|---|
| 7.0 | أول نشر على Cloudflare: Actions ← Deploy ← Run workflow، و `SUPABASE_SECRET_KEY` على الـ Worker (D-09) | ⬜ |
| 7.1 | مسح المواعيد والمرضى التجريبيين، ونقل الحسابات للعيادة (D-06، D-07) | ⬜ |
| 7.2 | العيادة بتدخّل البيانات الحقيقية من اللوحة ⏳ (A بيساعد) | ⬜ |
| 7.3 | الدومين + HTTPS | ⬜ |
| 7.4 | نسخة احتياطية يومية مشفّرة (GitHub Action) + تجربة استرجاع | ⬜ |
| 7.6 | اختبار كامل مع B | ⬜ |
| 7.8 | تدريب موظفة الاستقبال على اللوحة | ⬜ |

---

## 4. نقاط التسليم لـ B (نفس الجدول بـ FRONTEND.md)

| متى | A بيسلّم | كيف |
|---|---|---|
| أول يوم | الـ repo والمفتاح العام والجلسة | رسالة خاصة للمفاتيح |
| آخر أسبوع 1 | العقد كامل + القراءة حقيقية + `PhoneInput` | PR بـ `contract-change` |
| آخر أسبوع 2 | `getAvailableSlots` و `bookAppointment` حقيقيين | PR بـ `contract-change` |
| آخر أسبوع 3 | الحسابات و `getMyAppointments` و `cancelMyAppointment` | PR بـ `contract-change` |
| أسبوع 5-6 | الصور الحقيقية | من لوحة التحكم |

**إذا A تأخر:** بيحكي بدري، وبيخلّي الـ stub يرجع `not_implemented` برسالة واضحة، عشان B يكمّل.

---

## 5. إذا A هو اللي بيستنى
| بيستنى | البديل |
|---|---|
| الخدمات والمدد من العيادة | خدمات تجريبية بـ `seed.sql` (تنظيف 30 د، حشوة 45 د، عصب 60 د…)، وبعدين العيادة بتعدّل من اللوحة |
| دوام الدكتورة | دوام تجريبي (السبت-الخميس، 9-1 و 4-8)، وبعدين صفحة الدوام (5.7) |
| تأكيد يدوي ولا فوري (D-10) | `booking_mode = request`، والإعداد بيتغيّر بكبسة |
| صور العيادة | الواجهة بتعرض placeholder لحالها |
| مراجعة B لـ PR | بيكمّل على فرع جديد. وإذا مر يومين والتغيير مش بالقاعدة أو العقد أو الأمان، بيدمج وبيكتب "راجعه بعدين" |
| قرار من العيادة | أبسط خيار، و🟡 بـ `DECISIONS.md` |

## 6. شو بيستنى A من B
- مراجعة PRs تبع A خلال يوم (خصوصًا `contract-change`).
- Issues بـ `needs-backend` لما ينقص B إشي، بدل ما يكتب استعلامات بنفسه.
- **ولوحة التحكم:** إذا خلّص B بدري، بيساعد بالشكل (مكوّنات الجداول والنماذج)، و A بيضل ماسك المنطق والصلاحيات.

## 7. بيستنى من العيادة ⏳
الخدمات والمدد، الدوام، طريقة الحجز، سياسة الإلغاء، الواتساب والأرقام، الصور، والدومين. القائمة الكاملة بـ [PLAN.md](PLAN.md#-بنستنى-من-العيادة).
