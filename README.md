# الدكتورة نبال محاسنة — موقع العيادة

موقع ونظام إدارة لعيادة **الدكتورة نبال محاسنة (Dr. Nibal Mahasneh)**، طبّ وتجميل الأسنان، بفرعين بجنين. المريض بيتعرّف على العيادة وخدماتها، و**بيطلب موعد أونلاين** بالعيادة اللي بتناسبه، والدكتورة بتقبله أو بترفضه أو بتقترح وقت ثاني. ومن لوحة التحكم بتدير المواعيد والمرضى وملفاتهم والمعاينات والتكاليف والمدفوعات والعيادتين، وبتوصلها إشعارات واتساب.

- **المتطلبات الكاملة:** [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).
- **العيادتين:** جنين – دير أبو ضعيف (السبت، الاثنين، الأربعاء)، وجنين – المغيّر (الأحد، الثلاثاء، الخميس)، 9:00-16:00. الوقت حسب توقيت فلسطين (`Asia/Hebron`).
- **الخدمات:** التجميل (تبييض وتجميل الابتسامة)، الوقاية (تنظيف وعناية وقائية)، العلاج (حشوات وعناية باللثة)، والباقي ⏳ من العيادة.
- **اللغة:** عربي (RTL). الإنجليزي بعد الإطلاق (D-16).
- **الشكل:** من تصميم الصفحة الرئيسية ([الرابط](https://nabel-mohasneh-dental.lovable.app))، وصوره بـ [design/reference/](design/reference/) (D-21، D-24).

## الفريق

| | مين | GitHub | شو بتعمل |
|---|---|---|---|
| **A** | **هبة** | `@heba-dev-debug` | الباك إند، قاعدة البيانات، السيرفرات والنشر، ولوحة التحكم |
| **B** | **دانة** | `@dana-mariam` | الموقع اللي بيشوفه المريض: الصفحات والشكل والحجز، وشكل لوحة التحكم |

> الشغل مقسوم بين A و B، وبينهم "عقد" بـ `lib/`، وكل مهمة بـ Issue و PR صغير. التفاصيل بـ [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## الحالة الحالية

| | |
|---|---|
| جمع المعلومات من العيادة | ⬜ (الأسئلة جاهزة بـ [docs/CLIENT-QUESTIONS.md](docs/CLIENT-QUESTIONS.md)) |
| المتطلبات | ✅ ([docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)) |
| التصاميم | 🔄 (الرئيسية جاهزة، والباقي بنفس النظام) |
| قاعدة البيانات | ⬜ (المسودة بـ [docs/DATABASE.md](docs/DATABASE.md)) |
| البرمجة | ⬜ |

الخطة الكاملة بـ [docs/PLAN.md](docs/PLAN.md).

## التقنيات

| الجزء | التقنية |
|---|---|
| الواجهة والسيرفر | [Next.js](https://nextjs.org) 16 (App Router) + TypeScript |
| التنسيق | Tailwind CSS v4، والألوان والخطوط (Amiri، Tajawal) من `design/base.css` |
| قاعدة البيانات وتسجيل الدخول | [Supabase](https://supabase.com) (PostgreSQL + Auth + RLS)، منطقة Frankfurt |
| الصور | Supabase Storage |
| الاستضافة | Cloudflare Workers (مجاني) عبر OpenNext، والنشر من GitHub Actions |
| النسخ الاحتياطي | GitHub Actions، نسخة يومية مشفّرة |
| الإشعارات | Web Push على موبايل الدكتورة، وزر واتساب برسالة جاهزة للمريض (D-26) |

## ابدأ من هون 👋

**أول مرة بالمشروع؟** اقرأ بالترتيب: هاد الملف ← [docs/DECISIONS.md](docs/DECISIONS.md) ← [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) ← دورك بـ [docs/PLAN.md](docs/PLAN.md).

### إذا إنت A (الباك إند، قاعدة البيانات، لوحة التحكم)
← **[docs/BACKEND.md](docs/BACKEND.md)**

### إذا إنت B (الموقع اللي بيشوفه المريض)
← **[docs/FRONTEND.md](docs/FRONTEND.md)**

## التشغيل على جهازك

المتطلبات: Node.js 20 أو أحدث، و Git. وعلى **Windows**: [Microsoft Visual C++ Redistributable (x64)](https://aka.ms/vs/17/release/vc_redist.x64.exe)، لأن أداة Cloudflare (`workerd`) بتحتاجه، وبدونه `npm run build` بيوقف بخطأ `write EOF`.

```bash
git clone <repo-url>
cd nibal-clinic
npm install
cp .env.example .env.local   # وعبّي المفاتيح من Supabase (اطلبها من A)
npm run dev                  # بيفتح على http://localhost:3000
```

**لتشوف التصاميم:** الرئيسية على [الرابط](https://nabel-mohasneh-dental.lovable.app). وباقي الصفحات: افتح أي ملف من `design/` بالمتصفح، أو شغّل `python -m http.server 8000` وافتح `http://localhost:8000/design/book.html`.

## هيكل المجلدات (المخطّط)

```
app/(site)/     صفحات المريض: الرئيسية، الخدمة، الحجز، حسابي              ← B
app/admin/      لوحة تحكم العيادة: الصفحات والصلاحيات                    ← A
components/admin/ مكوّنات لوحة التحكم (الشكل)                          ← B
components/     مكوّنات مشتركة                                          ← B
lib/            الاتصال بـ Supabase، والعقد (queries + actions)         ← A
lib/mocks/      بيانات وهمية لحد ما يجهز A                              ← B
supabase/       migrations + seed + اختبارات                            ← A
design/         base.css، صور تصميم الرئيسية، وتصاميم HTML للصفحات الثانية
brand/          اللوجو والألوان
docs/           التوثيق
private/        ملفات العيادة الخاصة، ⛔ مش على GitHub
```

## التوثيق

| الملف | شو فيه |
|---|---|
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | **شو طالبة العيادة:** العيادتين، الحجز، الإشعارات، ملف المريض، المالية، اللوحة |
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
2. **معلومات المرضى حساسة.** الملف الطبي للطاقم بس وبصلاحية (D-13، D-27)، وما في صور أشعة بالنسخة الأولى، وما في بيانات مرضى حقيقية على جهاز التطوير.
3. **أي تعديل على قاعدة البيانات بملف migration.** ما في تعديل يدوي من لوحة Supabase.
4. **السيرفر هو اللي بيقرر إذا الموعد فاضي** (D-30)، مش المتصفح.
