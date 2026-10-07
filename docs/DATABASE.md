# قاعدة البيانات (مسودة)

هاي **مسودة** لـ A يبلّش منها بالمرحلة 1. بتتعدّل بعد رد العيادة.

> ⚠️ **وصلت المتطلبات الكاملة ([REQUIREMENTS.md](REQUIREMENTS.md)) وهاي المسودة لسا ما اتحدّثت إلها.** الجديد: `clinics` وكل إشي لكل عيادة (D-25)، حالة "وقت مقترح" (D-10)، ملف المريض والمعاينات (D-13)، المدفوعات والمصاريف (D-12)، والصلاحيات (D-27). المهام بـ [PLAN.md](PLAN.md) (1.1 لـ 1.15). A بيحدّث هاد الملف. كل تعديل بملف migration (شوف [CONTRIBUTING.md](CONTRIBUTING.md#قاعدة-البيانات)).

## العقد مع الواجهة: `lib/queries` (قراءة)

| الدالة | بترجع | للصفحة |
|---|---|---|
| `getSettings()` | اسم العيادة، الأرقام، العنوان، الخريطة، الدوام للعرض، نصوص الواجهة | الكل |
| `getServices()` | `ServiceCard[]` الظاهرة بالترتيب | الرئيسية، `/services` |
| `getService(slug)` | `ServiceDetail \| null` | `/services/[slug]` |
| `getDoctors()` | `DoctorCard[]` | `/clinic` (D-23) |
| `getDoctor(slug)` | `DoctorDetail \| null` | لما ينضم طبيب ثاني (`/doctors/[slug]`) |
| `getGallery()` | `GalleryItem[]` (قبل/بعد بموافقة بس) | `/clinic` |
| `getTestimonials()` و `getFaqs()` | قوائم | الرئيسية |
| `getAvailableSlots({ serviceId, date, doctorId? })` | `Slot[]`: `{ startsAt: string; doctorId: string; doctorName: string }` | `/book` |
| `getOpenDays({ serviceId, from, to, doctorId? })` | التواريخ اللي فيها وقت فاضي | تقويم `/book` |
| `getMyAppointments()` | `MyAppointment[]` | `/account` |

### أشكال البيانات: `lib/queries/types.ts` (مقترح)

B بيبني الـ mocks عليها من أول يوم، فأي تغيير فيها = `contract-change`.

```ts
export type LocalizedText = { ar: string; en?: string };   // D-16

export type ClinicSettings = {
  name: string;
  phones: string[];          // مع المقدّمة: "+970591234567"
  whatsapp: string;          // مع المقدّمة
  address: string;
  mapUrl: string | null;
  openingHoursText: string;  // للعرض بالفوتر: "السبت-الخميس 9:00-20:00"
  heroTitle: string;
  heroSubtitle: string;
  bookingMode: "request" | "instant";   // D-10
};

export type ServiceCard = {
  id: string;
  slug: string;
  name: LocalizedText;
  shortDescription: string;
  durationMin: number;
  priceFrom: number | null;
  showPrice: boolean;        // D-17
  imageUrl: string | null;   // null = placeholder
};

export type ServiceDetail = ServiceCard & {
  description: string;
  doctors: DoctorCard[];     // مين بيعمل هالخدمة
};

export type DoctorCard = {
  id: string;
  slug: string;
  name: string;
  title: string;             // "أخصائية تجميل وتقويم الأسنان"
  photoUrl: string | null;
};

export type DoctorDetail = DoctorCard & { bio: string; services: ServiceCard[] };

export type GalleryItem = { id: string; serviceName: string; beforeUrl: string; afterUrl: string; caption: string | null };
export type Testimonial = { id: string; name: string; text: string };
export type Faq = { id: string; question: string; answer: string };

export type Viewer =
  | { kind: "guest" }
  | { kind: "patient"; name: string }
  | { kind: "staff"; name: string; role: "owner" | "reception" };

export type Slot = { startsAt: string; doctorId: string; doctorName: string };   // startsAt ISO

export type MyAppointment = {
  id: string;
  number: number;
  startsAt: string;
  serviceName: string;
  doctorName: string;
  status: "requested" | "confirmed" | "arrived" | "completed" | "cancelled" | "no_show";
  canCancel: boolean;        // السيرفر بيحسبها من سياسة الإلغاء
};

export const APPOINTMENT_STATUS_LABEL: Record<MyAppointment["status"], string> = {
  requested: "بانتظار تأكيد العيادة",
  confirmed: "مؤكَّد",
  arrived: "وصل",
  completed: "تمّ",
  cancelled: "ملغى",
  no_show: "لم يحضر",
};
```

## Server Actions: `lib/actions` (كتابة)

```ts
// lib/actions/types.ts (شكل مقترح)
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ActionErrorCode; message: string } }; // message بالعربي، جاهز للعرض

export type ActionErrorCode =
  | "not_implemented" | "invalid_input" | "invalid_phone"
  | "slot_taken"        // حدا حجز نفس الوقت قبلك
  | "outside_hours"     // برّا الدوام أو بيوم عطلة
  | "too_soon"          // أقرب من أقل مدة مسموحة
  | "too_far"           // أبعد من آخر يوم مسموح
  | "rate_limited"      // مواعيد قادمة كثير لنفس الرقم (D-32)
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

| الدالة | شو بتعمل |
|---|---|
| `bookAppointment(input)` | الحجز. بتستدعي `book_appointment()` بالقاعدة |
| `cancelMyAppointment(id)` | المريض بيلغي موعد قادم (حسب سياسة الإلغاء) |
| `signUp` / `signIn` / `signOut` / `requestPasswordReset` / `updatePassword` | الحسابات بالموبايل وكلمة السر |
| `lib/actions/admin/*` | كل كتابة لوحة التحكم، وكل وحدة بتفحص `getStaff()` |

## الجداول

### العيادة والمحتوى
| الجدول | أهم الحقول |
|---|---|
| `clinic_settings` (سطر واحد) | `name`، `phones`، `whatsapp`، `address`، `map_url`، `hero_title`، `hero_subtitle`، `booking_mode` (`request`/`instant`)، `min_notice_hours`، `max_days_ahead`، `cancel_before_hours`، `slot_step_minutes` |
| `services` | `slug`، `name` (jsonb: ar، en)، `description`، `duration_min`، `price_from` (اختياري)، `show_price`، `sort`، `is_visible`، `image_url` |
| `doctors` | `slug`، `name`، `title` (أخصائي تقويم…)، `bio`، `photo_url`، `sort`، `is_visible` |
| `doctor_services` | `doctor_id`، `service_id` (مين بيعمل شو) |
| `gallery_items` | `service_id`، `before_url`، `after_url`، `caption`، **`consent_confirmed`** (إجباري true، D-19) |
| `testimonials` | `name`، `text`، `is_visible`، `sort` |
| `faqs` | `question`، `answer`، `sort` |

### الدوام
| الجدول | أهم الحقول |
|---|---|
| `working_hours` | `doctor_id`، `weekday` (0-6)، `starts`، `ends` (وقت محلي). أكثر من فترة باليوم مسموح (صبح ومسا) |
| `time_off` | `doctor_id` (فاضي = العيادة كلها)، `starts_at`، `ends_at`، `reason` |

### المرضى والمواعيد
| الجدول | أهم الحقول |
|---|---|
| `patients` | `full_name`، `phone` (unique، مع المقدّمة)، `email`، `user_id` (إذا عنده حساب)، `admin_note` |
| `appointments` | `number`، `patient_id`، `service_id`، `doctor_id`، `starts_at`، `ends_at`، `status`، `source` (`web`/`phone`/`walk_in`)، `patient_note`، `admin_note` |
| `appointment_events` | السجل: مين غيّر الحالة ومتى |
| `staff` | `user_id`، `role` (`owner`، `reception`) |
| `push_subscriptions` | إشعارات الحجز الجديد للعيادة |

**حالات الموعد:**
```
requested ──► confirmed ──► arrived ──► completed
    │             │            
    └─────────────┴──► cancelled        confirmed ──► no_show
```

### منع الحجز المزدوج (D-31)
```sql
create extension if not exists btree_gist;
alter table appointments add constraint no_overlap
  exclude using gist (doctor_id with =, tstzrange(starts_at, ends_at) with &&)
  where (status in ('requested', 'confirmed', 'arrived'));
```

## دوال مهمة
| الدالة | شو بتعمل |
|---|---|
| `get_available_slots(service, date, doctor?)` | الدوام ناقص الإجازات ناقص المحجوز، بخطوات `slot_step_minutes`، وبتحترم `min_notice_hours` |
| `book_appointment(...)` | بتعيد كل الفحوصات (D-30)، بتلاقي أو بتعمل المريض بالرقم، بتفحص الحد (D-32)، وبتحجز. التعارض بيرجع `slot_taken` |
| `set_appointment_status(id, status)` | الانتقالات المسموحة بس، وبتسجّل بـ `appointment_events` |

## الصلاحيات (RLS): الملخص
| | زائر | مريض مسجّل | موظف |
|---|---|---|---|
| الخدمات، الأطباء، المحتوى الظاهر | قراءة | قراءة | كل إشي |
| الدوام والإجازات | ما بيشوفها مباشرة، بس الأوقات الفاضية عبر الدالة | نفس الشي | كل إشي |
| المواعيد | ⛔ (بيحجز عبر الدالة بس) | مواعيده بس | كل إشي |
| المرضى | ⛔ | سطره بس | كل إشي |

## اختبارات لازم تكون (`npm run test:db`)
- الزائر ما بيقدر يقرأ مواعيد غيره، ولا يكتب بـ `appointments` مباشرة.
- حجز برّا الدوام، أو بيوم إجازة، أو أقرب من `min_notice_hours` ← مرفوض.
- حجزين بنفس الوقت لنفس الطبيب ← واحد بس بينجح.
- نفس الرقم فوق الحد ← `rate_limited`.
- `get_available_slots` ما بترجع وقت محجوز.
- الأوقات صح حول تغيير التوقيت الصيفي (`Asia/Hebron`).
