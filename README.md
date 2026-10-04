# الدكتورة نبال محاسنة — موقع العيادة

موقع عيادة **الدكتورة نبال محاسنة (Dr. Nibal Mahasneh)**، طب وجراحة الفم والأسنان، في فلسطين. المريض بيتعرّف على العيادة وخدماتها، و**بيحجز موعد أونلاين** (أو عبر واتساب). والعيادة بتدير المواعيد والمحتوى من لوحة التحكم.

- **الخدمات (من التصميم):** تجميل الابتسامة، زراعة الأسنان، تلبيس وجسور، تبييض الأسنان، حشوات تجميلية، إبر النضارة.
- **المدينة والعنوان:** ⏳، والوقت حسب توقيت فلسطين (`Asia/Hebron`).
- **اللغة:** عربي (RTL). الإنجليزي بعد الإطلاق (D-16).
- **الشكل:** موجود كفيديو تصميم أولي، والصور منه بـ [design/reference/](design/reference/) (D-21).

## الفريق

| | مين | GitHub | شو بتعمل |
|---|---|---|---|
| **A** | **هبة** | `@heba-dev-debug` | الباك إند، قاعدة البيانات، السيرفرات والنشر، ولوحة التحكم |
| **B** | **دانة** | `@dana-mariam` | الموقع اللي بيشوفه المريض: الصفحات والشكل والحجز |

> الشغل مقسوم بين A و B، وبينهم "عقد" بـ `lib/`، وكل مهمة بـ Issue و PR صغير. التفاصيل بـ [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## الحالة الحالية

| | |
|---|---|
| جمع المعلومات من العيادة | ⬜ (الأسئلة جاهزة بـ [docs/CLIENT-QUESTIONS.md](docs/CLIENT-QUESTIONS.md)) |
| التصاميم | ⬜ |
| قاعدة البيانات | ⬜ (المسودة بـ [docs/DATABASE.md](docs/DATABASE.md)) |
| البرمجة | ⬜ |

الخطة الكاملة بـ [docs/PLAN.md](docs/PLAN.md).

## التقنيات

| الجزء | التقنية |
|---|---|
| الواجهة والسيرفر | [Next.js](https://nextjs.org) 16 (App Router) + TypeScript |
| التنسيق | Tailwind CSS v4، والألوان والخطوط من `design/base.css` |
| قاعدة البيانات وتسجيل الدخول | [Supabase](https://supabase.com) (PostgreSQL + Auth + RLS)، منطقة Frankfurt |
| الصور | Supabase Storage |
| الاستضافة | Cloudflare Workers (مجاني) عبر OpenNext، والنشر من GitHub Actions |
| النسخ الاحتياطي | GitHub Actions، نسخة يومية مشفّرة |
| إشعار حجز جديد | Web Push على موبايل العيادة |

## ابدأ من هون 👋

**أول مرة بالمشروع؟** اقرأ بالترتيب: هاد الملف ← [docs/DECISIONS.md](docs/DECISIONS.md) ← [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) ← دورك بـ [docs/PLAN.md](docs/PLAN.md).

### إذا إنت A (الباك إند، قاعدة البيانات، لوحة التحكم)
← **[docs/BACKEND.md](docs/BACKEND.md)**

### إذا إنت B (الموقع اللي بيشوفه المريض)
← **[docs/FRONTEND.md](docs/FRONTEND.md)**

## التشغيل على جهازك

المتطلبات: Node.js 20 أو أحدث، و Git.

```bash
git clone <repo-url>
cd nibal-clinic
npm install
cp .env.example .env.local   # وعبّي المفاتيح من Supabase (اطلبها من A)
npm run dev                  # بيفتح على http://localhost:3000
```

**لتشوف التصاميم:** افتح أي ملف من `design/` بالمتصفح، أو شغّل `python -m http.server 8000` وافتح `http://localhost:8000/design/home.html`.

## هيكل المجلدات (المخطّط)

```
app/(site)/     صفحات المريض: الرئيسية، الخدمات، العيادة، الحجز، حسابي    ← B
app/admin/      لوحة تحكم العيادة                                       ← A
components/     مكوّنات مشتركة                                          ← B
lib/            الاتصال بـ Supabase، والعقد (queries + actions)         ← A
lib/mocks/      بيانات وهمية لحد ما يجهز A                              ← B
supabase/       migrations + seed + اختبارات                            ← A
design/         التصاميم (HTML) كمرجع للشكل النهائي
brand/          اللوجو والألوان
docs/           التوثيق
private/        ملفات العيادة الخاصة، ⛔ مش على GitHub
```

## التوثيق

| الملف | شو فيه |
|---|---|
| [docs/PLAN.md](docs/PLAN.md) | المراحل والمهام، ومين مسؤول عن كل مهمة |
| [docs/FRONTEND.md](docs/FRONTEND.md) | **خطة B:** أسبوع بأسبوع، شو بياخد من A، وشو ممنوع يكتب |
| [docs/BACKEND.md](docs/BACKEND.md) | **خطة A:** مرتبة حسب اللي بيستناه B، وعقد `lib/actions` |
| [docs/DATABASE.md](docs/DATABASE.md) | مسودة الجداول والصلاحيات ودوال الحجز |
| [docs/DECISIONS.md](docs/DECISIONS.md) | كل القرارات وليش، ودروس مهمة |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | طريقة الشغل: Git، الفروع، الـ PR، قاعدة البيانات |
| [docs/CLIENT-QUESTIONS.md](docs/CLIENT-QUESTIONS.md) | الأسئلة للعيادة قبل ما نبلّش |
| [docs/LAUNCH.md](docs/LAUNCH.md) | قائمة جاهزية الإطلاق |

## قواعد مهمة

1. **ما في مفاتيح سرية بالكود.** كلها بـ `.env.local`.
2. **معلومات المرضى حساسة.** ما في ملفات طبية ولا صور أشعة بالنسخة الأولى (D-13)، وما في بيانات مرضى حقيقية على جهاز التطوير.
3. **أي تعديل على قاعدة البيانات بملف migration.** ما في تعديل يدوي من لوحة Supabase.
4. **السيرفر هو اللي بيقرر إذا الموعد فاضي** (D-30)، مش المتصفح.
