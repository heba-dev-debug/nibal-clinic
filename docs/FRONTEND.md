# خطة الفرونت إند (B)

دليل B من أول يوم لحد الإطلاق، **بالتفصيل**. كل مهمة إلها "بطاقة" فيها: شو بتقرأ، أي ملفات، الخطوات، البديل إذا ناقصك إشي، ومتى بتعتبر خالصة.

**إذا إشي مش واضح أو ناقص، افتح Issue، ولا تخمّن.**

> الخطة الموازية: [BACKEND.md](BACKEND.md) (A). الأسابيع بالملفين نفسها.
>
> **القاعدة الذهبية: ما بتوقف أبدًا.** أي انتظار إله بديل. شوف "جدول البدائل" بـ [CONTRIBUTING.md](CONTRIBUTING.md#القاعدة-الذهبية-ما-حدا-بيوقف).
>
> **كيف بتمشي كل مهمة (من الـ Issue للدمج):** [CONTRIBUTING.md › دورة حياة المهمة](CONTRIBUTING.md#دورة-حياة-المهمة-خطوة-بخطوة). كل البطاقات تحت بتفترضها.

### فهرس
1. [دور B باختصار](#1-دور-b-باختصار)
2. [أول يوم](#2-أول-يوم)
3. [الملفات المرجعية](#3-الملفات-المرجعية)
4. [هيكل الصفحات والمكوّنات](#4-هيكل-الصفحات-والمكوّنات)
5. [كيف تجيب البيانات](#5-كيف-تجيب-البيانات)
6. [الـ mocks: الشغل قبل ما يجهز A](#6-الـ-mocks-الشغل-قبل-ما-يجهز-a)
7. [قواعد العرض](#7-قواعد-العرض-من-القرارات)
8. [الأسابيع وبطاقات المهام](#8-الأسابيع-وبطاقات-المهام)
9. [نقاط التسليم مع A](#9-نقاط-التسليم-مع-a)
10. [التواصل، و"شو أعمل لما…"](#10-التواصل-وشو-أعمل-لما)
11. [قاموس صغير](#11-قاموس-صغير)

---

## 1. دور B باختصار

B مسؤول عن **كل إشي بيشوفه المريض**: الصفحات، والمكوّنات، والشكل، وتجربة الحجز على الموبايل. المرجع دايمًا صور فيديو التصميم بـ `design/reference/` (D-21) والتصاميم بـ `design/*.html`.

### الملفات (B بيكتب فيها)
```
app/(site)/         كل صفحات المريض
components/         المكوّنات (Header، ServiceCard، …)
app/globals.css     الألوان والخطوط (Tailwind @theme)
public/             صور ثابتة (أيقونات، placeholder)
design/             التصاميم و base.css
lib/mocks/          بيانات وهمية لحد ما يجهز A (بس هون بـ lib/)
```

### ⛔ مش شغل B (بيطلبه من A)
| الشي | ليش | إذا بدك تغيير |
|---|---|---|
| `supabase/` (migrations، seed) | قاعدة البيانات | Issue بـ label `needs-backend` |
| `lib/supabase/`، `middleware.ts` | الاتصال والجلسات | Issue |
| `lib/queries/*` و `lib/actions/*` (جوّا الدوال) | "العقد": A بيكتبه | اقتراح بـ Issue، اتفاق، و A بينفّذ |
| `lib/database.types.ts` | ملف مولّد تلقائيًا | **ما بينعدّل بالإيد أبدًا** |
| `components/PhoneInput.tsx` | جزء من العقد (D-15) | Issue |
| `app/admin/`، `app/dev/` | لوحة التحكم وصفحات الفحص (A) | — |
| `.env.local` وأي مفاتيح | سرية | A بيبعتها |

### ⛔ ممنوع بالكود
- **استعلامات Supabase مباشرة** (`supabase.from(...)`) بالصفحات. `@/lib/queries` بس.
- **تقرير إذا الوقت فاضي** بالمتصفح. الواجهة **بتعرض** اللي بيرجع من `getAvailableSlots()` بس، والسيرفر بيقرر (D-30).
- **منطق تسجيل الدخول أو الصلاحيات.** الدوال الجاهزة من `lib/actions` بس.
- **أسماء خدمات أو أطباء أو أرقام تلفون ثابتة بالكود.** كلها من القاعدة (`getSettings()`، `getServices()`).
- **ألوان hex جوّا المكوّنات.** من الـ theme بس (`bg-plum`، مش `bg-[#4a1d3f]`).
- **أسئلة طبية بالفورم.** ملاحظة قصيرة اختيارية بس (D-13).
- **بيانات مرضى حقيقية** بالـ mocks أو الصور. أسماء وأرقام وهمية بس.

---

## 2. أول يوم

### بياخد من A
- [ ] دعوة على الـ repo (بتوصل إيميل من GitHub، لازم تنقبل)
- [ ] رابط Supabase و**المفتاح العام** (publishable) لملف `.env.local`، برسالة خاصة (مش بـ Issue ولا بقروب). **المفتاح السري ما بيلزم B**
- [ ] جلسة 30 دقيقة: تشغيل المشروع، `/dev/booking`، والمرور على `lib/queries`

### الأوامر (كل أمر لحاله)
```bash
git clone <repo-url>
```
```bash
cd nibal-clinic
```
```bash
npm install
```
```bash
cp .env.example .env.local
```
بـ `.env.local` بينحطوا أول سطرين من A (الرابط والمفتاح العام). وبعدين:
```bash
npm run dev
```
`http://localhost:3000`: إذا طلعت الصفحة المؤقتة، تمام ✅. إذا طلعت رسالة "المفاتيح ناقصة"، راجع `.env.local`.

### القراءة (بالترتيب، تقريبًا ساعتين)
1. `README.md`
2. `docs/CONTRIBUTING.md` كامل، وخصوصًا **دورة حياة المهمة**
3. `docs/DECISIONS.md`، وخصوصًا قسم "الحجز" (D-10 لـ D-23) و D-30
4. `docs/DATABASE.md` ← **العقد** و**أشكال البيانات**
5. هاد الملف كامل
6. صور التصميم بـ `design/reference/` واحدة واحدة، مع `design/README.md`

### إعداد الجهاز (مرة وحدة)
- VS Code مع إضافات: ESLint، Tailwind CSS IntelliSense، Prettier.
- بالمتصفح: DevTools ← وضع الموبايل (Ctrl+Shift+M) ← 375px. **هيك بينجرّب كل إشي.**

---

## 3. الملفات المرجعية

| الملف | متى | ليش |
|---|---|---|
| `design/reference/` + `design/*.html` + `design/base.css` | كل صفحة أو مكوّن | الشكل المرجعي: المسافات والألوان والنصوص |
| `docs/DATABASE.md` (العقد وأشكال البيانات) | كل ما تحتاج بيانات | الدوال المتاحة وشو بترجع |
| `lib/queries/types.ts` | وقت كتابة props | أشكال البيانات: `ServiceCard`، `Slot`… |
| `lib/actions/types.ts` | الحجز والتسجيل | شو بينبعت وشو بيرجع |
| `docs/DECISIONS.md` | قبل أي قرار شكل أو سلوك | يمكن القرار مأخوذ |
| `docs/PLAN.md` | بداية كل أسبوع | المهام وحالة A |
| `node_modules/next/dist/docs/` | قبل أي API من Next.js مش أكيد | Next.js 16 فيه تغييرات |

---

## 4. هيكل الصفحات والمكوّنات

### الصفحات (حسب قائمة التصميم، D-23)
```
app/(site)/layout.tsx                  الهيدر + الفوتر + زر واتساب + زر "احجز موعدك"
app/(site)/page.tsx                    /                       الرئيسية (فيها قسم "التقنية" #technology)
app/(site)/services/page.tsx           /services               كل الخدمات
app/(site)/services/[slug]/page.tsx    /services/braces        خدمة
app/(site)/clinic/page.tsx             /clinic                 العيادة: الدكتورة، صور العيادة، قبل وبعد
app/(site)/contact/page.tsx            /contact                تواصل معنا
app/(site)/book/page.tsx               /book?service=braces    الحجز
app/(site)/book/done/page.tsx          /book/done?n=1042       وصلنا طلب الموعد
app/(site)/account/page.tsx            /account                مواعيدي
app/(site)/account/login/page.tsx      /account/login          الدخول
app/(site)/account/register/page.tsx   /account/register       حساب جديد
app/(site)/account/reset-password/page.tsx                     كلمة سر جديدة
app/(site)/privacy/page.tsx، terms/page.tsx                    الصفحات القانونية
app/(site)/not-found.tsx               404
```
> القائمة بالتصميم (D-21): الرئيسية، التقنية، الخدمات، العيادة، تواصل. ولأنه في طبيبة وحدة (D-20)، الدكتورة جوّا "العيادة". إذا انضم طبيب ثاني، بتنضاف `/doctors`.
>
> لما تخلص الرئيسية، **بتنمسح** `app/page.tsx` المؤقتة، لأن `app/(site)/page.tsx` بتحل محلها.

### المكوّنات (`components/`)
| المكوّن | شو بيعمل | Server ولا Client | بالمهمة |
|---|---|---|---|
| `Header` | اللوجو، القائمة، زر "احجز موعدك" | Server | 2.1 |
| `MobileMenu` | فتح وسكّر القائمة على الموبايل | Client | 2.1 |
| `Footer` | العنوان، الدوام، الأرقام، روابط | Server | 2.1 |
| `WhatsAppButton` | زر عائم، برسالة جاهزة | Server | 2.1 |
| `BookButton` | "احجز موعدك"، ثابت تحت على الموبايل | Server | 2.1 |
| `Button`، `Section`، `SectionTitle` | الأساسيات بنفس شكل التصميم | Server | 2.2 |
| `ServiceCard` | كرت الخدمة: الصورة/الأيقونة، الاسم، المدة، السعر | Server | 2.2 |
| `DoctorCard`، `DoctorPhoto` | الدكتورة، والصورة مع placeholder | Server | 2.2 |
| `Price` | "ابتداءً من 150 ₪" أو "السعر بعد الكشف" | Server | 2.2 |
| `Hero`، `TechnologySection`، `CallToAction` | أقسام الرئيسية | Server | 2.3 |
| `ClinicGallery3D` | معرض صور العيادة بأسهم (الفيديو 04-06) | Client | 2.3 |
| `Testimonials`، `Faq` | آراء المرضى، أسئلة بتنفتح | Server / Client | 2.3 |
| `BeforeAfterSlider` | سحب بين قبل وبعد | Client | 2.6 |
| `MapEmbed`، `OpeningHours` | الخريطة والدوام | Server | 2.7 |
| `BookingSteps` | الخطوات وشريط التقدّم | Client | 3.1 |
| `ServicePicker`، `DayPicker`، `TimeSlots` | اختيار الخدمة، اليوم، الساعة | Client | 3.1، 3.2 |
| `PhoneInput` | **من A** (D-15). B بيستخدمه بس | Client | 3.3 |
| `AppointmentCard` | موعد بصفحة مواعيدي، وزر إلغاء | Client | 4.3 |
| `AuthForm` | الدخول وحساب جديد | Client | 4.2 |

**قاعدة:** المكوّن Server إلا إذا بده `useState` أو تفاعل. وإذا بده، `"use client"` بأول سطر، والبيانات بتنزله كـ props.

---

## 5. كيف تجيب البيانات

كل الدوال **Server-only**: بتنستدعى بـ Server Components (الصفحات والـ layout).

```tsx
// app/(site)/services/[slug]/page.tsx
import { notFound } from "next/navigation";
import { getService } from "@/lib/queries";

export default async function ServicePage({ params }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const service = await getService(slug);
  if (!service) notFound();
  return <ServiceDetailView service={service} />;
}
```

> ⚠️ Next.js 16: `params` و `searchParams` **Promise**، فلازم `await`.

| بدك | استخدم | بترجع |
|---|---|---|
| اسم العيادة، الأرقام، الواتساب، العنوان، الدوام، نصوص الواجهة | `getSettings()` | `ClinicSettings` |
| مين الزائر (زائر، مريض، أو موظف) | `getViewer()` | `Viewer` |
| الخدمات | `getServices()` | `ServiceCard[]` |
| صفحة خدمة | `getService(slug)`، وإذا `null` فـ `notFound()` | `ServiceDetail \| null` |
| الدكتورة | `getDoctors()` | `DoctorCard[]` |
| قبل وبعد، آراء المرضى، الأسئلة الشائعة | `getGallery()`، `getTestimonials()`، `getFaqs()` | قوائم |
| الأيام اللي فيها وقت فاضي | `getOpenDays({ serviceId, from, to })` | `string[]` (تواريخ) |
| الساعات الفاضية بيوم | `getAvailableSlots({ serviceId, date })` | `Slot[]` |
| الحجز | `bookAppointment(input)` | `ActionResult<BookAppointmentResult>` |
| مواعيدي | `getMyAppointments()` | `MyAppointment[]` |

**الأشكال الكاملة** بـ [DATABASE.md](DATABASE.md#أشكال-البيانات-libqueriestypests-مقترح).

### نتيجة الـ actions: دايمًا هيك
```tsx
const result = await bookAppointment(input);
if (result.ok) {
  router.push(`/book/done?n=${result.data.number}`);
} else if (result.error.code === "slot_taken") {
  // رسالة لطيفة، ورجوع لاختيار الساعة، بدون مسح الاسم والرقم
} else {
  setError(result.error.message); // الرسالة جاهزة بالعربي من السيرفر
}
```

---

## 6. الـ mocks: الشغل قبل ما يجهز A

بأول أسبوع، A لسا بيبني القاعدة. B ما بيستنى: بيشتغل على **بيانات وهمية بنفس الشكل بالزبط**، وبيبدّلها بسطر واحد لما تجهز.

### الخطوات
1. **النوع:** إذا `lib/queries/types.ts` موجود، الاستيراد منه. إذا لسا لأ، بينتسخ النوع من [DATABASE.md](DATABASE.md#أشكال-البيانات-libqueriestypests-مقترح) لـ `lib/mocks/types.ts` **بنفس الاسم والحقول بالزبط** (هاد الملف بينمسح لما يسلّم A مهمة 1.12).
2. **الملف:** `lib/mocks/services.ts`:
```ts
// MOCK until #<issue> — replace with getServices() from @/lib/queries
import type { ServiceCard } from "./types"; // بعد 1.12: from "@/lib/queries/types"

export const mockServices: ServiceCard[] = [
  {
    id: "s1", slug: "cleaning", name: { ar: "تنظيف الأسنان" },
    shortDescription: "تنظيف وتلميع لابتسامة أنظف", durationMin: 30,
    priceFrom: 100, showPrice: true, imageUrl: null,
  },
  {
    id: "s2", slug: "braces", name: { ar: "تقويم الأسنان" },
    shortDescription: "تقويم ثابت وشفاف", durationMin: 45,
    priceFrom: null, showPrice: false, imageUrl: null,
  },
];

export async function getServices(): Promise<ServiceCard[]> {
  return mockServices;
}
```
3. **بالصفحة:** `import { getServices } from "@/lib/mocks/services";`
4. **لما يجهز A:** سطر الاستيراد بيصير `@/lib/queries`، والـ mock بينمسح، والـ Issue بيتسكّر.

### القواعد
- **الحالات الصعبة بالـ mock:** خدمة بدون صورة، سعر مخفي، اسم طويل، قائمة فاضية، يوم بدون أوقات.
- كل mock عليه تعليق `// MOCK until #<issue>`.
- **قبل الإطلاق `lib/mocks/` لازم يكون فاضي.** الفحص: `grep -r "lib/mocks" app components` (لازم ما يطلع إشي).

---

## 7. قواعد العرض (من القرارات)

| القاعدة | التفاصيل |
|---|---|
| **الأوقات** (D-18) | بتوقيت فلسطين دايمًا، بصيغة: "الثلاثاء 14 تشرين الأول · 4:30 م". بـ `Intl.DateTimeFormat("ar", { timeZone: "Asia/Hebron", … })`، **ولا مرة** `new Date().getHours()` لحالها |
| **السعر** (D-17) | إذا `showPrice` = false أو `priceFrom` = null: "السعر بعد الكشف". وإلا "ابتداءً من 150 ₪" |
| **زر "احجز موعدك"** | ظاهر دايمًا: بالهيدر، وثابت تحت على الموبايل |
| **الطبيب** (D-20) | خطوة "اختار الطبيب" **بتنخفى** إذا في طبيب واحد ظاهر |
| **الحجز على الموبايل أول** | أزرار الأوقات كبيرة (44px على الأقل)، وما في قوائم منسدلة صغيرة |
| **الوقت انحجز** (`slot_taken`) | رسالة لطيفة، والأوقات بتنعرض من جديد، **بدون مسح الاسم والرقم** |
| **حالة الموعد** (D-10) | `APPOINTMENT_STATUS_LABEL[status]` من `@/lib/queries/types` |
| **الموبايل** (D-15) | كل خانة رقم: `<PhoneInput>`، بتعطي `+970591234567` |
| **النماذج** | `onSubmit` + `useState`، مش `<form action>` (React 19 بيمسح الخانات بعد الخطأ) |
| **تأكيد الإلغاء** | على الصفحة (كبسة ثانية)، مش `confirm()` (بيتسكّر لحاله ببعض المتصفحات) |
| **النصوص** (D-21) | فصحى زي التصميم |
| **RTL** | الصفحة RTL. الأرقام والإنجليزي جوّا `dir="ltr"` إذا خربت |
| **الصور** | `next/image`، WebP، و `alt` بالعربي لكل صورة |
| **الحركات و 3D** | جوّا `prefers-reduced-motion: no-preference`، وصورة ثابتة بدلها مع "توفير البيانات" أو النت الضعيف |
| **حجم الموقع** | تحت 3 ميجا مضغوط (D-04). ما في مكتبات 3D ثقيلة بدون اتفاق مع A |

---

## 8. الأسابيع وبطاقات المهام

**الرموز:** 🟢 ما بتستنى حدا · 🟡 بتبلّش ببديل (mock) وبتربط لما يخلّص A. **ما في مهمة بتوقف B.**

**كل بطاقة فيها:**
- **الهدف:** شو المهمة باختصار.
- **اقرأ:** شو لازم ينقرأ قبل البداية.
- **الملفات:** وين الكتابة.
- **الخطوات:** بالترتيب.
- **البديل:** إذا ناقص إشي.
- **خلصت لما:** فوق شروط [CONTRIBUTING.md › متى المهمة تعتبر منتهية](CONTRIBUTING.md#متى-المهمة-تعتبر-منتهية-).
- **الفرع والـ commit:** الاسم المقترح.

---

### الأسبوع 0: التصميم (قبل الكود)

#### ─1.3 · الهوية 🟢
- **الهدف:** الألوان والخطوط والمسافات من فيديو التصميم بملف واحد.
- **اقرأ:** D-21، و `design/reference/` كلها.
- **الملفات:** `design/base.css`
- **الخطوات:**
  1. من كل صورة، الألوان بأداة color picker: البنفسجي الغامق (plum)، الوردي الفاتح (mauve)، الخلفية، النص، الحدود.
  2. متغيّرات: `--color-plum`، `--color-mauve`، `--color-bg`، `--color-text`، `--color-muted`…
  3. الخطوط: خط عربي للعناوين وخط للنص (Google Fonts، بيدعم العربي)، أقرب إشي للفيديو.
  4. المسافات والزوايا (radius) والظلال.
  5. التباين (النص على الخلفية) بأداة contrast checker: 4.5:1 على الأقل.
- **البديل:** اللوجو ⏳ من العيادة. لحد ما يوصل: اسم العيادة كنص بالخط.
- **خلصت لما:** `base.css` فيه كل الألوان والخطوط، و A شافه.
- **الفرع:** `docs/brand` · **commit:** `docs: brand colors and fonts from design video`

#### ─1.4 · تصاميم HTML 🟢
- **الهدف:** صفحة HTML لكل صفحة مش موجودة بالفيديو، عشان الشكل يكون واضح قبل React.
- **اقرأ:** `design/README.md`.
- **الملفات:** `design/home.html`، `service.html`، `clinic.html`، `book.html`، `book-done.html`، `account.html`، ومع A `admin.html`.
- **الخطوات:**
  1. `home.html` من الفيديو بالزبط.
  2. `book.html`: **الموبايل أول**. كل خطوة شاشة: الخدمة ← اليوم ← الساعة ← المعلومات ← تأكيد. وحالة "الوقت انحجز".
  3. `book-done.html`، `account.html` (قادمة، سابقة، ملغاة، وزر الإلغاء بكبستين).
  4. `service.html`، `clinic.html`.
  5. `admin.html` مع A: مواعيد اليوم، الأسبوع، الخدمات، الدوام.
  6. العرض: `python -m http.server 8000` ← `http://localhost:8000/design/home.html`.
- **البديل:** إذا العيادة ما ردّت على إشي (مثلًا الأسعار)، بيتصمّم بالحالتين.
- **خلصت لما:** كل الصفحات موجودة، متجرّبة على 375px، و A شافها (والعيادة إذا أمكن).
- **الفرع:** `docs/design-pages` · **commit:** `docs: html designs for booking and account pages`

---

### الأسبوع 1: الأساس

**A هالأسبوع:** الـ repo، Supabase، Cloudflare، القاعدة، والعقد (0.1 لـ 1.12). **فـ B على mocks.**

#### 0.5 · الـ theme 🟢
- **الهدف:** `base.css` يصير Tailwind، فبتنكتب `bg-plum` بدل ألوان.
- **اقرأ:** D-05.
- **الملفات:** `app/globals.css`، `app/layout.tsx` (الخطوط بـ `next/font`).
- **الخطوات:**
  1. `@theme { --color-plum: …; --color-mauve: …; … }` بـ `globals.css`، من `base.css` بالزبط.
  2. الخطوط بـ `next/font/google` بـ `app/layout.tsx`، وربطها بـ `--font-…`.
  3. التأكد من `<html lang="ar" dir="rtl">` (A بيحطه بـ 0.4).
  4. صفحة تجربة مؤقتة فيها كل لون وخط، وبعدين بتنمسح.
- **خلصت لما:** `bg-plum`، `text-mauve`، والخطوط شغّالة. ما في hex برّا `globals.css`.
- **الفرع:** `feat/theme` · **commit:** `feat: tailwind theme from design base.css`

#### 2.1 · الـ Layout 🟡
- **الهدف:** الهيدر والفوتر وواتساب وزر الحجز على كل الصفحات.
- **اقرأ:** `video-01.jpg` (الهيدر)، `video-07/08.jpg` (الفوتر)، D-21، D-22.
- **الملفات:** `app/(site)/layout.tsx`، `components/Header.tsx`، `MobileMenu.tsx`، `Footer.tsx`، `WhatsAppButton.tsx`، `BookButton.tsx`.
- **الخطوات:**
  1. `layout.tsx` بيجيب `getSettings()` وبيمرّرها للهيدر والفوتر.
  2. الهيدر: اللوجو (أو الاسم)، القائمة (الرئيسية، التقنية `/#technology`، الخدمات، العيادة، تواصل)، وزر "احجز موعدك" ← `/book`.
  3. الموبايل: زر ☰ بيفتح `MobileMenu`، وبيتسكّر بكبسة رابط أو Esc.
  4. الفوتر: العنوان، `openingHoursText`، الأرقام كروابط `tel:`، وواتساب.
  5. `WhatsAppButton`: عائم، `https://wa.me/<whatsapp بدون +>?text=<رسالة>`.
  6. `BookButton` ثابت تحت على الموبايل بس (تحت `md`).
  7. الفحص: كل الروابط، 375px و 1280px، و Tab بالكيبورد.
- **البديل:** `lib/mocks/settings.ts` بنوع `ClinicSettings` لحد ما تجهز `getSettings()`.
- **خلصت لما:** الـ layout على كل الصفحات، مطابق للفيديو، وما في رقم أو اسم مكتوب بالكود.
- **الفرع:** `feat/site-layout` · **commit:** `feat: site layout with header, footer and whatsapp`

#### 2.2 · المكوّنات الأساسية 🟢
- **الهدف:** القطع اللي بتتكرر بكل الصفحات.
- **اقرأ:** `video-03.jpg` (كروت الخدمات الست)، D-17، D-20.
- **الملفات:** `components/Button.tsx`، `Section.tsx`، `SectionTitle.tsx`، `ServiceCard.tsx`، `DoctorCard.tsx`، `DoctorPhoto.tsx`، `Price.tsx`.
- **الخطوات:**
  1. `Button`: نوعين (أساسي ممتلئ، وثانوي بإطار)، وحالة `disabled` و"جاري…".
  2. `Price`: بياخد `priceFrom` و `showPrice`، وبيرجع النص الصح.
  3. `ServiceCard`: صورة أو أيقونة (`imageUrl === null`)، الاسم، المدة ("30 دقيقة")، `Price`، والكرت كله رابط لـ `/services/[slug]`.
  4. `DoctorPhoto`: صورة أو placeholder لطيف (مش أيقونة شخص رمادية).
  5. التجربة على mock فيه: اسم طويل، بدون صورة، سعر مخفي.
- **البديل:** `lib/mocks/services.ts` و `doctors.ts` (المثال بالقسم 6).
- **خلصت لما:** الكروت مطابقة للفيديو، وكل الحالات الصعبة مرتّبة.
- **الفرع:** `feat/base-components` · **commit:** `feat: service and doctor cards`

#### — · المكوّنات كـ Issues 🟢
- **الهدف:** كل مكوّن بالجدول (قسم 4) إله Issue من نموذج "مهمة"، للمتابعة.
- **خلصت لما:** الـ Issues موجودة على GitHub Project.

**التسليم آخر الأسبوع:** Layout شغّال على كل الصفحات، وكرت خدمة مطابق للتصميم.

---

### الأسبوع 2: صفحات الموقع

**A هالأسبوع:** `get_available_slots` و `book_appointment` حقيقيين. **العقد وصل (1.12):** الـ mocks بتتبدّل بـ `@/lib/queries`.

#### — · تبديل الـ mocks بالحقيقي 🟢 (أول إشي بالأسبوع)
- **الخطوات:** قراءة PR الـ `contract-change` من A ← كل `@/lib/mocks/…` بيصير `@/lib/queries` ← مسح `lib/mocks/types.ts` والـ mocks اللي صار إلها حقيقي ← تجربة ← تسكير الـ Issues.
- **إذا الشكل الحقيقي مختلف عن الـ mock:** العقد ما بيتعدّل من B. Issue لـ A.

#### 2.3 · الرئيسية 🟢
- **الهدف:** الصفحة الرئيسية بالزبط زي الفيديو.
- **اقرأ:** `video-01` لـ `08`، و `design/home.html`.
- **الملفات:** `app/(site)/page.tsx`، `components/Hero.tsx`، `TechnologySection.tsx`، `ClinicGallery3D.tsx`، `Testimonials.tsx`، `Faq.tsx`، `CallToAction.tsx`.
- **الخطوات (قسم قسم، وكل قسم commit):**
  1. **الواجهة:** `heroTitle` و `heroSubtitle` من `getSettings()`، السن 3D (صورة أو فيديو خفيف)، وزر الحجز.
  2. **التقنية** (`id="technology"`): "دقّة ترى ما لا يُرى" وثلاث كروت (تشخيص رقمي، خطة مصمّمة لك، تعقيم وأمان كامل).
  3. **الخدمات:** "كل ما تحتاجه ابتسامتك في مكان واحد"، `getServices()` ← `ServiceCard`، وزر "كل الخدمات".
  4. **معرض العيادة 3D:** `ClinicGallery3D` بأسهم وسحب على الموبايل.
  5. **آراء المرضى والأسئلة:** إذا القائمة فاضية، **القسم ما بيطلع**.
  6. **"ابتسامتك الجديدة تبدأ من هنا":** احجز، واتساب، اتصال.
  7. مسح `app/page.tsx` المؤقتة.
- **البديل:** صور العيادة ⏳: placeholder بنفس المقاس. السن 3D: صورة ثابتة لحد ما ينحسم.
- **خلصت لما:** مطابقة للفيديو على الموبايل والكمبيوتر، وبتفتح بسرعة على 4G (Lighthouse أداء فوق 80).
- **الفرع:** `feat/home-page` · **commit:** `feat: home page sections`

#### 2.4 · الخدمات وصفحة الخدمة 🟢
- **الملفات:** `app/(site)/services/page.tsx`، `services/[slug]/page.tsx`.
- **الخطوات:**
  1. `/services`: كل الخدمات بشبكة (عمود على الموبايل، 3 على الكمبيوتر).
  2. `/services/[slug]`: الاسم، الوصف، المدة، السعر، وزر "احجز هذه الخدمة" ← `/book?service=<slug>`.
  3. `generateMetadata`: عنوان ووصف لكل خدمة.
  4. خدمة مش موجودة أو مخفية ← `notFound()`.
- **خلصت لما:** كل خدمة إلها صفحة، والزر بيفتح الحجز والخدمة مختارة.
- **الفرع:** `feat/services-pages`

#### 2.5 · صفحة العيادة 🟢
- **الملفات:** `app/(site)/clinic/page.tsx`.
- **الخطوات:** الدكتورة (`getDoctors()`، صورة ونبذة)، صور العيادة (`ClinicGallery3D`)، وقسم قبل وبعد (2.6).
- **خلصت لما:** مطابقة لـ `design/clinic.html`.
- **الفرع:** `feat/clinic-page`

#### 2.6 · قبل وبعد 🟢
- **الملفات:** `components/BeforeAfterSlider.tsx`، وقسم بـ `/clinic`.
- **الخطوات:** سلايدر بالسحب (ماوس ولمس)، وبالكيبورد (الأسهم). `getGallery()`. إذا فاضية، القسم ما بيطلع.
- **تذكير:** الصور بموافقة المريض بس (D-19). الموافقة بلوحة التحكم (A)، و B بيعرض اللي بيرجع.
- **الفرع:** `feat/before-after`

#### 2.7 · تواصل معنا 🟢
- **الملفات:** `app/(site)/contact/page.tsx`، `MapEmbed.tsx`، `OpeningHours.tsx`.
- **الخطوات:** الخريطة (`mapUrl`، وإذا null ما بتطلع)، الأرقام `tel:`، واتساب، الدوام، العنوان.
- **الفرع:** `feat/contact-page`

#### 2.8 · 404 والحالات الفاضية 🟢
- **الخطوات:** `app/(site)/not-found.tsx` (بالعربي، وزر للرئيسية والحجز). ومراجعة كل صفحة: شو بيطلع إذا القائمة فاضية؟
- _(`app/error.tsx` من A، فما في داعي تنعمل.)_
- **الفرع:** `feat/not-found`

**التسليم آخر الأسبوع:** الزائر بيتصفّح كل الموقع ببيانات حقيقية.

---

### الأسبوع 3: الحجز (أهم أسبوع)

**A هالأسبوع:** إشعار الحجز للعيادة، وتسجيل الدخول. و `getAvailableSlots` و `bookAppointment` **جاهزين** (أو بيرجعوا `not_implemented`).

#### 3.1 · خطوات الحجز 🟢
- **الهدف:** المريض بيحجز من الموبايل بأقل كبسات.
- **اقرأ:** D-10، D-14، D-20، D-30، `design/book.html`، و `/dev/booking` (مثال A).
- **الملفات:** `app/(site)/book/page.tsx` (Server: بيجيب الخدمات والأطباء)، `components/BookingSteps.tsx` (Client: الخطوات)، `ServicePicker.tsx`.
- **الخطوات:**
  1. الصفحة بتجيب `getServices()` و `getDoctors()` وبتمرّرهم لـ `BookingSteps`.
  2. الحالة بـ `useState`: `{ serviceId, doctorId?, date?, startsAt?, name, phone, note }`.
  3. إذا `?service=braces` بالرابط، الخدمة مختارة والبداية من اليوم.
  4. خطوة الطبيب **مخفية** إذا طبيب واحد (D-20).
  5. شريط تقدّم فوق، وزر "رجوع" ما بيمسح إشي.
  6. الملخص قبل التأكيد: الخدمة، اليوم والساعة بتوقيت فلسطين، الاسم والرقم.
- **خلصت لما:** التنقّل بين الخطوات رايح جاي بدون ما يضيع إشي.
- **الفرع:** `feat/booking-steps`

#### 3.2 · اليوم والساعة 🟡
- **الملفات:** `components/DayPicker.tsx`، `TimeSlots.tsx`.
- **الخطوات:**
  1. `DayPicker`: أسبوعين قدام، الأيام من `getOpenDays()`. الأيام المسكّرة باهتة وما بتنكبس.
  2. اختيار يوم ← `getAvailableSlots({ serviceId, date })` (عبر الطريقة اللي جهّزها A بـ `/dev/booking`).
  3. `TimeSlots`: أزرار كبيرة (44px)، مقسومة "صباحًا" و"مساءً"، بتوقيت فلسطين.
  4. **ولا وقت بينحسب بالمتصفح.** بيتعرض اللي رجع بس (D-30).
  5. وقت التحميل: skeleton. وإذا ما في أوقات: "لا توجد مواعيد متاحة في هذا اليوم، جرّب يومًا آخر".
- **البديل:** `lib/mocks/slots.ts` (كل نص ساعة من 9 لـ 5، ويوم الجمعة فاضي) لحد ما تجهز.
- **خلصت لما:** الأوقات من السيرفر، والأيام المسكّرة ما بتنكبس.
- **الفرع:** `feat/booking-slots`

#### 3.3 · المعلومات والتحقق 🟢
- **الملفات:** خطوة المعلومات جوّا `BookingSteps`.
- **الخطوات:**
  1. الاسم (إجباري، حرفين على الأقل).
  2. `<PhoneInput>` (D-15).
  3. ملاحظة اختيارية (200 حرف)، وتحتها سطر: "يُرجى عدم كتابة معلومات طبية مفصّلة" (D-13).
  4. رسائل الخطأ تحت الخانة، بالعربي، بعد الخروج من الخانة مش أثناء الكتابة.
  5. `onSubmit` + `useState` (مش `<form action>`).
- **خلصت لما:** ما بتنبعت معلومات ناقصة، والرسائل واضحة.
- **الفرع:** `feat/booking-form`

#### — · ربط زر التأكيد 🟡
- **الخطوات:**
  1. `bookAppointment(input)`، والزر بيصير "جاري الحجز…" ومعطّل (ما في حجزين بكبستين).
  2. `ok` ← `/book/done?n=<number>`.
  3. `slot_taken` ← رسالة لطيفة، رجوع لخطوة الساعة وتحديث الأوقات، **والاسم والرقم بيضلّوا**.
  4. أي خطأ ثاني ← `error.message` كما هو.
  5. `not_implemented` (إذا A لسا ما خلّص) ← نفس الشي، الرسالة جاهزة.
- **خلصت لما:** حجز حقيقي بيوصل للقاعدة، وبيطلع بلوحة التحكم.

#### 3.5 · "وصلنا طلب الموعد" 🟢
- **الملفات:** `app/(site)/book/done/page.tsx`.
- **الخطوات:** رقم الموعد، اليوم والساعة، الحالة ("بانتظار تأكيد العيادة" أو "مؤكَّد" حسب D-10)، العنوان والخريطة، زر "أضف إلى التقويم" (ملف `.ics`)، وواتساب.
- **خلصت لما:** الصفحة مفهومة لحالها، والمريض بيعرف شو الجاي.
- **الفرع:** `feat/booking-done`

**التسليم آخر الأسبوع:** زائر بيحجز موعد حقيقي من الموبايل.

---

### الأسبوع 4: الحسابات والتلميع

**A هالأسبوع:** بيبلّش لوحة التحكم. إذا خلّص B بدري، بيساعد بالشكل (و A ماسك المنطق والصلاحيات).

#### 4.2 · الدخول وحساب جديد ونسيت كلمة السر 🟡
- **اقرأ:** `/dev/auth` (مثال A).
- **الملفات:** `app/(site)/account/login/page.tsx`، `register/page.tsx`، `reset-password/page.tsx`، `components/AuthForm.tsx`.
- **الخطوات:**
  1. الدخول: خانة "الموبايل أو البريد الإلكتروني"، كلمة السر، و"نسيت كلمة السر".
  2. بعد النجاح: `?next=` إذا موجود، وإلا `/account`، وبعدها `router.refresh()`.
  3. حساب جديد: الاسم، `PhoneInput`، البريد الإلكتروني، كلمة السر.
  4. نسيت كلمة السر: إذا رجع `no_reset_email`، زر واتساب العيادة.
- **البديل:** الدوال بترجع `not_implemented` لحد ما يجهز A، والرسالة بتنعرض.
- **الفرع:** `feat/auth-pages`

#### 4.3 · مواعيدي 🟡
- **الملفات:** `app/(site)/account/page.tsx`، `components/AppointmentCard.tsx`.
- **الخطوات:** القادمة فوق والسابقة تحت، الحالة بـ `APPOINTMENT_STATUS_LABEL`. زر "إلغاء" إذا `canCancel` بس، بكبستين على الصفحة. وإذا ما في مواعيد: زر "احجز موعدك".
- **البديل:** `lib/mocks/appointments.ts` بنوع `MyAppointment[]` (فيه موعد من كل حالة).
- **الفرع:** `feat/my-appointments`

#### 4.4 · "احفظ معلوماتي" 🟡
- **الخطوات:** بصفحة "وصلنا طلب الموعد"، إذا زائر: دعوة لعمل حساب لمتابعة المواعيد، والاسم والرقم معبّيين.
- **الفرع:** `feat/save-my-info`

#### 2.9 · SEO محلي 🟢
- **الخطوات:** `generateMetadata` لكل صفحة، `app/sitemap.ts`، `app/robots.ts`، و JSON-LD نوع `Dentist` بالـ layout (الاسم، العنوان، التلفون، الدوام، من `getSettings()`). الفحص بـ Google Rich Results Test.
- **الفرع:** `feat/local-seo`

---

### الأسبوع 5-6: الإطلاق

#### 7.5 · الخصوصية والشروط وسياسة الإلغاء 🟡
- **البديل:** النص من العيادة ⏳. لحد ما يوصل: نص مؤقت عليه "مسودة".

#### 7.6 · اختبار كامل مع A 🟢
قائمة الفحص بـ [LAUNCH.md](LAUNCH.md): حجز زائر، حجز بحساب، حجزين بنفس الوقت من جهازين، إلغاء، تأكيد من اللوحة. على أندرويد وآيفون، و 4G ضعيف.

#### 7.7 · Google Business Profile و Search Console 🟢

#### — · تنظيف 🟢 (شرط للإطلاق)
`lib/mocks/` فاضي، وما في استيراد منه، وما في `console.log`.

---

## 9. نقاط التسليم مع A

| متى | A بيسلّم | B بيعمل |
|---|---|---|
| **أول يوم** | الـ repo والمفاتيح | بيشغّل المشروع |
| **آخر أسبوع 1** | العقد كامل + القراءة حقيقية + `PhoneInput` | بيبدّل الـ mocks بالحقيقي |
| **آخر أسبوع 2** | `getAvailableSlots()` و `bookAppointment()` حقيقيين + `/dev/booking` | بيربط خطوات الحجز |
| **آخر أسبوع 3** | الحسابات و `getMyAppointments()` | بيربط صفحات الحساب |
| **أسبوع 5-6** | الصور الحقيقية | بيتأكد من العرض |

**إذا تأخر A:** B بيكمّل على البديل (mock) بنفس النوع، وبيفتح Issue "طلب" إذا ما كان مفتوح، وبيبدّل لما يجهز. **ما بيوقف.**

---

## 10. التواصل، و"شو أعمل لما…"

**كل الطلبات من خلال Issues بنماذج جاهزة.** التفاصيل بـ [CONTRIBUTING.md](CONTRIBUTING.md#كيف-تطلب-إشي-من-الشخص-الثاني).

| لما… | شو تعمل |
|---|---|
| بدك بيانات أو دالة أو حقل مش موجود | نموذج **"طلب من الشخص الثاني"** ← A. **مع البديل اللي شغّال عليه** (mock بـ `lib/mocks/`) |
| التصميم مش واضح أو فيه تعارض | أبسط خيار، 🟡 بـ `DECISIONS.md`، وسؤال لـ A |
| العيادة ما ردّت على إشي | أبسط خيار، 🟡، وكمّل. وبينضاف لجدول "بنستنى من العيادة" بـ `PLAN.md` |
| bug بالبيانات أو الأوقات | نموذج **"مشكلة"** ← A، مع صورة وخطوات |
| الوقت بيطلع غلط بساعة | غالبًا المنطقة الزمنية. تأكد من `timeZone: "Asia/Hebron"`. إذا صح وبرضو غلط، Issue لـ A |
| `npm run build` فشل | اقرأ أول خطأ (مش الأخير). غالبًا نوع غلط أو import ناقص |
| CI أحمر على الـ PR | "Details"، صلّح، و push. ما في طلب مراجعة وهو أحمر |
| تعارض (conflict) بـ `PLAN.md` | `git pull origin main`، خذ السطرين (تبع A وتبعك)، و commit |
| خلصت مهمة | PR، والنموذج بيفتح لحاله، و `Closes #X` |
| A فتح PR | المراجعة خلال يوم. وإذا فيه `contract-change`، اقرأ "شو تغيّر للشخص الثاني" |
| خلصت كل المهام بدري | خبّر A: مساعدة بشكل لوحة التحكم |

---

## 11. قاموس صغير

| الكلمة | يعني |
|---|---|
| **العقد** | الدوال والأنواع بـ `lib/queries` و `lib/actions`. A بيكتبها، و B بيستخدمها |
| **mock** | بيانات وهمية بنفس شكل الحقيقي، لحد ما يجهز |
| **stub** | دالة موجودة بس لسا بترجع `not_implemented` |
| **Server Component** | بيشتغل على السيرفر، بيجيب بيانات، ما فيه `useState` |
| **Client Component** | بيشتغل بالمتصفح، أول سطر `"use client"`، للتفاعل والنماذج |
| **Server Action** | دالة بتنستدعى من المتصفح وبتشتغل على السيرفر (زي `bookAppointment`) |
| **slot** | وقت فاضي للحجز |
| **`contract-change`** | label على PR غيّر العقد: لازم ينقرأ منيح |
| **تجربة على الموبايل** | `npm run dev`، وافتح رابط **Network** اللي بيطبعه (`http://192.168.x.x:3000`) من موبايل على نفس الواي فاي |
| **RTL** | من اليمين لليسار |
