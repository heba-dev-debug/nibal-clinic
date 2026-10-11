# قاعدة البيانات (مسودة)

هاي **مسودة** لـ A يبلّش منها بالمرحلة 1، مكتوبة على المتطلبات الكاملة ([REQUIREMENTS.md](REQUIREMENTS.md)). كل تعديل بملف migration (شوف [CONTRIBUTING.md](CONTRIBUTING.md#قاعدة-البيانات)).

**الجديد عن المسودة الأولى:** عيادتين وكل إشي إله عيادة (D-25)، الحجز طلب والدكتورة بتقبل أو بترفض أو بتقترح وقت (D-10)، ملف المريض والمعاينات (D-13)، المدفوعات والمصاريف (D-12)، الصلاحيات (D-27)، والإشعارات (D-26). **انشال:** `testimonials` (المرحلة 8) و `booking_mode`. و `gallery_items` **رجعت** (حالاتنا، D-19).

---

## العقد مع الواجهة: `lib/queries` (قراءة)

> ✅ **العقد موجود بالكود (1.12، موقع المريض):** `lib/queries/types.ts`، `lib/queries/index.ts`، `lib/actions/types.ts`، `lib/actions/booking.ts`، `lib/actions/account.ts`. كل دالة **لسا بترجع بيانات تجريبية** من `lib/queries/mock-source.ts`، ومكتوب جنبها `TODO(رقم المهمة)`.
> **لما تجهز الجداول:** بيتبدّل **جوّا** الدالة بس (استعلام Supabase)، وبينشال سطرها من `mock-source.ts`. ولا صفحة بتتغيّر. ولما يفضى `mock-source.ts`، بينمسح هو و `lib/mocks`.
> ✅ **فضي `mock-source.ts` وانمسح (4.3):** كل دوال الموقع صارت بتقرأ من القاعدة. `lib/mocks` بيضل بس لمعاينة اللوحة `/dev/admin-preview` (بدون حساب).
> **من المتصفح:** الأيام والأوقات الفاضية عبر Server Actions: `fetchOpenDays` و `fetchAvailableSlots` (`lib/actions/booking.ts`)، وهن بيستدعوا نفس الدوال بالسيرفر (D-30).
> ✅ **عقد لوحة التحكم موجود وحقيقي (1.12):** القراءة بـ `lib/queries/admin.ts`، والإجراءات بـ `lib/actions/admin/` (`appointments.ts`، `finance.ts`، `tools.ts`)، والصلاحية بـ `lib/auth/staff.ts` (`getStaff`، `requirePermission`)، ونصوص واتساب بـ `lib/messages.ts`. كل دالة بتفحص الصلاحية أول إشي، والقاعدة بتفحصها كمان (RLS).
> - **الرابط الخاص (D-33):** القاعدة بتخزّن الـ hash بس، فكل إجراء بيبعت رسالة بيعطي الموعد رابط جديد. الرابط اللي بآخر رسالة هو الشغّال.
> - **`/admin` حقيقي (5.1):** `middleware.ts` بيبعت اللي مش داخل على صفحة الدخول الوحيدة `/account/login`، و `app/admin/(dashboard)/layout.tsx` بيتأكد إنه من `staff`، وكل صفحة بتفحص صلاحيتها. `/dev/admin-preview` بيضل على `lib/mocks` للشكل. لسا ناقص: الموظفين والصلاحيات (5.14).

### موقع المريض
| الدالة | بترجع | للصفحة |
|---|---|---|
| `getSettings()` | `ClinicSettings`: الاسم، الأرقام، الواتساب، نصوص الواجهة | الكل |
| `getClinics()` | `Clinic[]`: العيادتين بالأيام والساعات | الرئيسية (#clinics)، `/book` |
| `getServices({ clinicId? })` | `ServiceCard[]` الظاهرة بالترتيب (أو بعيادة) | الرئيسية، `/book` |
| `getService(slug)` | `ServiceDetail \| null` | `/services/[slug]` |
| `getDoctors()` | `DoctorCard[]` | `/book` (الخطوة مخفية لطبيبة وحدة، D-20) |
| `getFaqs()` | `Faq[]` | الرئيسية |
| `getGallery({ category? })` | `GalleryItem[]` الظاهرة بالترتيب (D-19) | `/cases`، وعيّنة بالرئيسية |
| `getSiteContent()` | `SiteContent`: نصوص الرئيسية من `site_content` | الرئيسية |
| `getAnnouncement()` | `Announcement \| null`: الإعلان الظاهر هلق | كل الموقع |
| `getVisitingDays({ serviceId })` | `VisitingDay[]`: أيام زيارة الطبيب اللي بيعمل الخدمة | صفحة الخدمة، `/book` |
| `getOpenDays({ clinicId, serviceId, from, to, doctorId? })` | `string[]`: التواريخ اللي فيها وقت فاضي | تقويم `/book` |
| `getAvailableSlots({ clinicId, serviceId, date, doctorId? })` | `Slot[]` | `/book` |
| `getProposal(token)` | `Proposal \| null` | `/book/proposal/[token]` |
| `getAppointmentByToken(token)` | `PublicAppointment \| null` (D-33) | `/a/[token]` |
| `getViewer()` | `Viewer` | الكل |
| `getMyAppointments()` | `MyAppointment[]` | `/account` |

### لوحة التحكم (`lib/queries/admin/*`)، كل وحدة بتفحص `getStaff()` والصلاحية
| الدالة | بترجع | الصلاحية |
|---|---|---|
| `getDashboard({ clinicId? })` | `DashboardStats` | `appointments` (والمبالغ مع `finance` بس) |
| `getAppointments({ clinicId?, from, to, status? })` | `AdminAppointment[]` | `appointments` |
| `getRequests({ clinicId? })` | `AdminAppointment[]` بحالة `requested` | `appointments` |
| `getPatients({ search?, clinicId? })` | `PatientSummary[]` | `patients` |
| `getPatientFile(patientId)` | `PatientFile` (الأقسام الطبية والمالية بس إذا عنده صلاحيتها) | `patients` (+ `medical`، `finance`) |
| `getFinance({ clinicId?, month })` | `FinanceSummary` | `finance` |
| `getExpenses({ clinicId?, month })` | `Expense[]` | `finance` |
| `getStaffMembers()` | `StaffMember[]` | `owner` |
| `getToday({ clinicId? })` | `AdminAppointment[]` اليوم بالترتيب ("يومي") | `appointments` |
| `getTomorrowReminders({ clinicId? })` | `AdminAppointment[]` بكرة مع `remindedAt` | `appointments` |
| `getAffectedAppointments({ clinicId?, startsAt, endsAt })` | المواعيد اللي بيلمسها إغلاق أو إلغاء زيارة | `appointments` |
| `getDebtors({ clinicId? })` | `PatientSummary[]` اللي `balance > 0` | `finance` |
| `getCashbox({ clinicId?, date })` | `{ byMethod, byClinic, expenses, total }` | `finance` |
| `getDoctorsAdmin()` + `getDoctorSessions({ from, to })` | الأطباء وأيام الزائرين | `settings` |
| `searchAdmin(q)` | مرضى ومواعيد بالاسم أو الرقم أو رقم الموعد | `patients` |

### أشكال البيانات: `lib/queries/types.ts` (مقترح)

B بيبني الـ mocks عليها من أول يوم، فأي تغيير فيها = `contract-change`.

```ts
export type LocalizedText = { ar: string; en?: string };   // D-16

export type ClinicSettings = {
  name: string;              // "نبال محاسنة"
  phones: string[];          // مع المقدّمة: "+970591234567"
  whatsapp: string;          // واتساب العيادة للمرضى (مش رقم إشعارات الدكتورة)
  heroTitle: string;
  heroSubtitle: string;
};

export type Clinic = {
  id: string;
  slug: string;              // "deir-abu-daif"، "al-mughayyir"
  name: string;              // "عيادة دير أبو ضعيف"
  area: string;              // "جنين – دير أبو ضعيف"
  address: string | null;
  mapUrl: string | null;
  phone: string | null;      // مع المقدّمة (D-15)
  days: number[];            // 0 = الأحد … 6 = السبت. دير أبو ضعيف [6, 1, 3]، المغيّر [0, 2, 4]
  hoursText: string;         // "9:00 ص – 4:00 م"
  opensAt: string;           // "09:00" (لبيانات Google، 2.9)
  closesAt: string;          // "16:00"
};

export type ServiceCard = {
  id: string;
  slug: string;
  name: LocalizedText;
  category: string;          // "التجميل"، "الوقاية"، "العلاج" (التصميم)
  icon: string | null;       // اسم أيقونة lucide: "sparkles"، "shield-check"، "heart"
  shortDescription: string;
  durationMin: number;
  priceFrom: number | null;
  showPrice: boolean;        // D-17
  clinicIds: string[];       // بأي عيادة
};

export type ServiceDetail = ServiceCard & { description: string };

export type DoctorCard = { id: string; slug: string; name: string; title: string; photoUrl: string | null };

export type Faq = { id: string; question: string; answer: string };

// D-19: a published before/after case. No patient name or link to the patient file.
export type GalleryItem = {
  id: string;
  category: string;          // "تبييض"، "تلبيس"…
  title: string;             // "تبييض بجلسة واحدة"
  description: string | null;
  beforeUrl: string;
  afterUrl: string;
};

export type SiteContent = { heroTitle: string; heroSubtitle: string; heroText: string; aboutTitle: string; aboutText: string };
export type Announcement = { id: string; text: string; endsAt: string | null };
export type VisitingDay = { date: string; clinicId: string; clinicName: string; doctorName: string; starts: string; ends: string };

export type Viewer =
  | { kind: "guest" }
  | { kind: "patient"; name: string }
  | { kind: "staff"; name: string; role: StaffRole; permissions: Permission[] };

export type Slot = { startsAt: string; clinicId: string; doctorId: string; doctorName: string };   // startsAt ISO

export type AppointmentStatus =
  | "requested"   // بانتظار تأكيد الدكتورة
  | "proposed"    // الدكتورة اقترحت وقت ثاني، بانتظار المريض
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "arrived"
  | "completed"
  | "no_show";

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  requested: "بانتظار تأكيد الدكتورة",
  proposed: "وقت مقترح بانتظار ردّك",
  confirmed: "مؤكَّد",
  rejected: "مرفوض",
  cancelled: "ملغى",
  arrived: "وصل",
  completed: "مكتمل",
  no_show: "لم يحضر",
};

export type MyAppointment = {
  id: string;
  number: number;
  startsAt: string;
  clinicName: string;
  serviceName: string;
  doctorName: string;
  status: AppointmentStatus;
  previousStartsAt: string | null; // لما status = "proposed": الوقت اللي طلبه المريض
  proposalToken: string | null;    // للرد من "مواعيدي"
  canCancel: boolean;              // السيرفر بيحسبها من سياسة الإلغاء
};

// D-33: what the private appointment link shows. First name only, no phone, nothing medical.
export type PublicAppointment = {
  number: number;
  firstName: string;
  startsAt: string;
  clinicName: string;
  clinicAddress: string | null;
  mapUrl: string | null;
  serviceName: string;
  status: AppointmentStatus;
  cancelReason: string | null;
  canCancel: boolean;
  proposal: { token: string; requestedStartsAt: string } | null;   // إذا status = "proposed"
};

export type Proposal = {
  appointmentNumber: number;
  clinicName: string;
  serviceName: string;
  requestedStartsAt: string;
  proposedStartsAt: string;
  expiresAt: string;
  state: "open" | "accepted" | "declined" | "expired";
};

// ---------- لوحة التحكم ----------
export type StaffRole = "owner" | "doctor" | "reception";
export type Permission = "appointments" | "patients" | "medical" | "finance" | "settings";   // D-27

export type AdminAppointment = {
  patientNotified: boolean;     // D-26: انبعتت رسالة للمريض بعد آخر تغيير؟
  id: string;
  number: number;
  startsAt: string;
  endsAt: string;
  clinicId: string;
  clinicName: string;
  serviceName: string;
  doctorName: string;
  patient: { id: string; name: string; phone: string };
  status: AppointmentStatus;
  source: "web" | "phone" | "walk_in";
  patientNote: string | null;
};

export type DashboardStats = {
  today: AdminAppointment[];
  newRequests: number;
  upcomingCount: number;
  patientsCount: number;
  dueTotal: number | null;      // null إذا ما عنده صلاحية finance
  paidThisMonth: number | null;
};

export type PatientSummary = {
  id: string;
  name: string;
  phone: string;
  appointmentsCount: number;
  lastVisit: string | null;
  noShowCount: number;
  balance: number | null;       // المتبقي عليه. null بدون finance
};

export type Visit = {
  id: string;
  date: string;
  clinicName: string;
  doctorName: string;
  diagnosis: string | null;
  medicalNotes: string | null;
  treatmentPlan: string | null;
  procedures: Procedure[];
};

export type Procedure = {
  id: string;
  serviceName: string;
  tooth: string | null;         // مثلًا "36"
  description: string | null;
  cost: number;
  status: "planned" | "done";
};

export type Payment = {
  id: string;
  paidAt: string;
  amount: number;
  method: "cash" | "card" | "transfer" | "other";
  clinicName: string;
  note: string | null;
};

export type PatientFile = {
  patient: { id: string; name: string; phone: string; birthDate: string | null; generalNotes: string | null };
  appointments: AdminAppointment[];
  visits: Visit[] | null;       // null بدون صلاحية medical
  finance: { totalCost: number; totalPaid: number; balance: number; payments: Payment[] } | null; // null بدون finance
};

export type Expense = { id: string; clinicId: string; clinicName: string; spentAt: string; category: string; amount: number; note: string | null };

export type FinanceSummary = {
  revenue: number;   // المدفوع فعلًا بالفترة
  expenses: number;
  net: number;
  due: number;       // المتبقي على كل المرضى
  byClinic: { clinicId: string; clinicName: string; revenue: number; expenses: number }[];
};

export type StaffMember = { id: string; name: string; role: StaffRole; permissions: Permission[]; clinicIds: string[] };
```

**المبالغ:** بالشيكل (₪)، `numeric(10,2)` بالقاعدة.

```ts
// lib/actions/types.ts: اللي بيرجع من إجراءات اللوحة على الموعد (قبول، رفض، اقتراح، تغيير، إلغاء)
export type PatientMessage = { phone: string; text: string };   // لزر "أرسل للمريض عبر واتساب" (D-26)
export type AppointmentActionResult = { appointment: AdminAppointment; patientMessage: PatientMessage };
```
بعد ما الدكتورة تبعت، اللوحة بتستدعي `markPatientNotified(appointmentId)`.

---

## Server Actions: `lib/actions` (كتابة)

```ts
// lib/actions/types.ts (شكل مقترح)
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ActionErrorCode; message: string } }; // message بالعربي، جاهز للعرض

export type ActionErrorCode =
  | "not_implemented" | "invalid_input" | "invalid_phone"
  | "slot_taken"        // حدا حجز نفس الوقت قبلك
  | "outside_hours"     // برّا دوام العيادة أو بيوم مسكّرة فيه
  | "too_soon" | "too_far"
  | "rate_limited"      // طلبات قادمة كثير لنفس الرقم (D-32)
  | "proposal_expired"  // الوقت المقترح خلصت مهلته أو انرد عليه
  | "forbidden"         // ما عنده الصلاحية (D-27)
  | "phone_taken" | "wrong_credentials" | "unknown";

export type BookAppointmentInput = {
  clinicId: string;
  serviceId: string;
  doctorId?: string;       // إذا ما اختار، السيرفر بيختار طبيب فاضي
  startsAt: string;        // ISO، من getAvailableSlots
  patient: { name: string; phone: string; note?: string }; // phone مع المقدّمة (D-15)
};

export type BookAppointmentResult = { number: number; startsAt: string; clinicName: string; status: "requested" };
```

| الدالة | شو بتعمل |
|---|---|
| `bookAppointment(input)` | طلب الموعد. بتستدعي `book_appointment()`، وبتبعت Web Push للدكتورة (D-26) |
| `respondToProposal({ token, accept })` | المريض بيقبل الوقت المقترح (← مؤكَّد) أو بيرفضه (← ملغى) |
| `cancelByToken(token)` | المريض بيلغي من رابط الموعد الخاص (حسب `cancel_before_hours`، D-33) |
| `cancelMyAppointment(id)` | المريض بيلغي موعد قادم (حسب سياسة الإلغاء) |
| `signUp` / `signIn` / `signOut` / `requestPasswordReset` / `updatePassword` | الحسابات (D-35): الدخول برقم الموبايل أو الإيميل، والحساب بينعمل بدون تأكيد. رابط كلمة السر بيرجع على `/auth/callback` ← `/account/new-password` |
| `lib/actions/admin/appointments.ts` | `acceptRequest`، `rejectRequest(reason?)`، `proposeNewTime(startsAt)`، `setStatus`، `createManualAppointment`، `reschedule`، **`cancelAppointment(id, reason?)`** (مع رسالة)، **`deleteAppointment(id)`** (للغلط، بدون رسالة، D-34) |
| `lib/actions/admin/patients.ts` | `updatePatient`، `saveVisit` (المعاينة)، `saveProcedure` (`medical`) |
| `lib/actions/admin/finance.ts` | `addPayment`، `addExpense`، `updateExpense`، `deleteExpense` (`finance`) |
| `lib/actions/admin/settings.ts` | الخدمات والأسعار، العيادات، الدوام والإجازات، **أطباء زائرين وجلساتهم**، الإعدادات (`settings`)، والموظفين (`owner`) |
| `lib/actions/admin/gallery.ts` | `saveGalleryItem` (بيرفض بدون موافقة)، `deleteGalleryItem`، `reorderGallery`، ورفع الصور لـ bucket `gallery` (`settings`) |
| `lib/actions/admin/tools.ts` | `createManualAppointment` (مع إنشاء مريض)، `closeTime({ clinicId?, startsAt, endsAt, reason, announce })`، `markReminded`، `completeWithPayment(id, amount, method)`، `saveSiteContent`، `saveAnnouncement` |

**كل** دالة بـ `lib/actions/admin/*` أول سطر فيها: `const staff = await requirePermission("…")`. وكل إجراء بيغيّر موعد بيرجع كمان `patientMessage` عشان اللوحة تفتح زر واتساب جاهز (D-26).

---

## الجداول

> ✅ **أول أربع migrations موجودة** (`supabase/migrations/`، المهام 1.1 لـ 1.4): العيادة والعيادتين والخدمات والأطباء، الدوام وأيام الزيارة والإجازات، المرضى والمواعيد وسجلها، ومنع الحجز المزدوج. و `supabase/seed.sql` فيه دوام العيادتين الحقيقي وخدمات تجريبية بدون أسعار.
> - **RLS شغّال على كل جدول من أول يوم:** الزائر بيقرأ الظاهر بس، والمرضى والمواعيد ما إلهم أي صلاحية عامة لحد 1.9.
> - **أيام الأسبوع:** 0 = الأحد … 6 = السبت (زي `getDay()` بـ JS). **رقم الموعد** بيبلّش من 1001.
> - **الفحص:** `npm run test:db` بيشغّل كل الـ migrations والـ seed بـ Postgres بالذاكرة (PGlite)، بدون Docker ولا مشروع Supabase.

### العيادة والمحتوى
| الجدول | أهم الحقول |
|---|---|
| `clinic_settings` (سطر واحد) | `name`، `phones`، `whatsapp`، `hero_title`، `hero_subtitle`، `min_notice_hours`، `max_days_ahead`، `cancel_before_hours`، `slot_step_minutes`، **`proposal_hold_hours`** (كم بيضل الوقت المقترح محجوز) |
| **`clinics`** | `slug`، `name`، `area`، `address`، `map_url`، `phone`، `sort`، `is_active` |
| `services` | `slug`، `name` (jsonb)، **`category`**، **`icon`**، `short_description`، `description`، `duration_min`، `price_from`، `show_price`، `sort`، `is_visible` |
| **`clinic_services`** | `clinic_id`، `service_id` (أي خدمة بأي عيادة) |
| `doctors` | `slug`، `name`، `title`، `bio`، `photo_url`، `sort`، `is_visible`، **`is_visiting`** (طبيب زائر بأيام محددة، D-28) |
| `doctor_services` | `doctor_id`، `service_id` |
| `faqs` | `question`، `answer`، `sort`، `is_visible` |
| **`gallery_items`** | حالاتنا (D-19): `category`، `title`، `description`، `before_path`، `after_path` (Storage)، **`consent_confirmed`** (`check = true`)، `consent_note`، `is_visible`، `sort`، `created_by`. **بدون `patient_id`** |
| **`site_content`** | `key` (مثلًا `hero_title`، `about_text`)، `value`. كل نصوص الرئيسية من هون (D-29) |
| **`announcements`** | `text`، `starts_at`، `ends_at`، `is_visible`، `clinic_id` (اختياري). شريط بأعلى الموقع ("العيادة مغلقة يوم الخميس") |

### الدوام
| الجدول | أهم الحقول |
|---|---|
| `working_hours` | **`clinic_id`**، `doctor_id`، `weekday` (0-6)، `starts`، `ends` (وقت محلي). أكثر من فترة باليوم مسموح |
| `time_off` | **`clinic_id`** (فاضي = العيادتين)، `doctor_id` (فاضي = الكل)، `starts_at`، `ends_at` (**يوم كامل أو ساعات**، D-29)، `reason` |
| **`doctor_sessions`** | أيام الطبيب الزائر بالتاريخ (D-28): `doctor_id`، `clinic_id`، `date`، `starts`، `ends`، `note`. **الأوقات الفاضية لخدمات الطبيب الزائر بتنحسب من هون بدل `working_hours`** |

**البيانات الحقيقية (R-1):** دير أبو ضعيف: السبت، الاثنين، الأربعاء. المغيّر: الأحد، الثلاثاء، الخميس. 9:00-16:00. **قاعدة:** الطبيب ما بيكون إله دوام بعيادتين بنفس الوقت (فحص بالـ migration أو trigger).

### المرضى والمواعيد
| الجدول | أهم الحقول |
|---|---|
| `patients` | `full_name`، `phone` (unique، مع المقدّمة)، `email`، `birth_date`، `general_notes` (مش طبية)، `user_id` (إذا عنده حساب) |
| `appointments` | `number`، `patient_id`، **`clinic_id`**، `service_id`، `doctor_id`، `starts_at`، `ends_at`، `status`، `source` (`web`/`phone`/`walk_in`)، `patient_note`، `admin_note`، `reject_reason`، **`previous_starts_at`**، **`proposal_token_hash`**، **`proposal_expires_at`**، **`access_token_hash`** (رابط الموعد الخاص، D-33)، **`cancel_reason`**، **`cancelled_by`** (`patient`/`clinic`)، **`patient_notified_at`** (آخر مرة انبعتت رسالة واتساب للمريض بعد تغيير، D-26)، **`reminded_at`** (تذكير بكرة، 5.19) |
| `appointment_events` | السجل: مين غيّر شو ومتى (الحالة، الوقت) |

**حالات الموعد (D-10):**
```
requested ──► confirmed ──► arrived ──► completed
    │   ▲          │  │
    │   │          │  └──► no_show
    │   │          ▼
    ├──►proposed ◄─┘ (الدكتورة بتقترح وقت جديد، حتى لموعد مؤكَّد)
    │      │
    │      └──► cancelled (المريض رفض، أو خلصت المهلة)
    ├──► rejected
    └──► cancelled (المريض لغى)
```
- **اقتراح وقت:** `starts_at` بيصير الوقت المقترح، والقديم بـ `previous_starts_at`، و `status = proposed`. هيك منع الحجز المزدوج **بيمسك الوقت المقترح** لحاله.
- **الرابط للمريض:** token عشوائي، بينحفظ **hash** بس (`proposal_token_hash`)، وبينتهي بعد `proposal_hold_hours`. موعد مقترح خلصت مهلته بيصير `cancelled` (pg_cron كل 15 دقيقة، أو وقت القراءة).

### ملف المريض (D-13): للموظفين بصلاحية `medical` بس
| الجدول | أهم الحقول |
|---|---|
| `visits` | `patient_id`، `appointment_id` (اختياري)، `clinic_id`، `doctor_id`، `visit_date`، `diagnosis`، `medical_notes`، `treatment_plan`، `created_by` |
| `procedures` | `patient_id`، `visit_id`، `service_id`، `tooth`، `description`، `cost`، `status` (`planned`/`done`) |
| `medical_access_log` | `staff_id`، `patient_id`، `action` (`view`/`edit`)، `at`. كل فتح أو تعديل لملف طبي |

### المالية (D-12): للموظفين بصلاحية `finance` بس
| الجدول | أهم الحقول |
|---|---|
| `payments` | `patient_id`، `clinic_id`، `procedure_id` (اختياري)، `amount`، `method`، `paid_at`، `note`، `received_by` |
| `expenses` | `clinic_id`، `category` (إيجار، مواد، رواتب، أخرى)، `amount`، `spent_at`، `note`، `created_by` |
| view `patient_balances` | لكل مريض: مجموع تكلفة الإجراءات المنعملة − مجموع المدفوع = **المتبقي** |

### الموظفين والإشعارات
| الجدول | أهم الحقول |
|---|---|
| `staff` | `user_id`، `name`، `role` (`owner`/`doctor`/`reception`)، **`permissions`** (`text[]`)، `doctor_id` (إذا طبيب)، `clinic_ids` (فاضي = الكل) |
| `push_subscriptions` | أجهزة الدكتورة والموظفين للـ Web Push: `staff_id`، `endpoint`، `keys`، `created_at` (D-26) |

**`owner`** عنده كل الصلاحيات دايمًا. الاستقبال افتراضيًا `appointments` و `patients`.

### منع الحجز المزدوج (D-31)
```sql
create extension if not exists btree_gist;
alter table appointments add constraint no_overlap
  exclude using gist (doctor_id with =, tstzrange(starts_at, ends_at) with &&)
  where (status in ('requested', 'proposed', 'confirmed', 'arrived'));
```
(على الطبيب، مش العيادة: الدكتورة ما بتقدر تكون بمكانين.)

---

## دوال مهمة
| الدالة | شو بتعمل |
|---|---|
| `get_available_slots(clinic, service, date, doctor?)` | دوام **العيادة** بهاليوم ناقص الإجازات ناقص المحجوز، بخطوات `slot_step_minutes`، وبتحترم `min_notice_hours`. والخدمة لازم تكون بالعيادة |
| `book_appointment(...)` | بتعيد كل الفحوصات (D-30)، بتلاقي أو بتعمل المريض بالرقم، بتفحص الحد (D-32)، وبتحجز بحالة `requested`. التعارض بيرجع `slot_taken` |
| `set_appointment_status(id, status, reason?)` | الانتقالات المسموحة بس (الرسمة فوق)، وبتسجّل بـ `appointment_events` |
| `propose_new_time(id, starts_at)` | بتفحص الوقت الجديد زي الحجز، بتحطه، وبترجع الـ token (مرة وحدة) |
| `respond_to_proposal(token, accept)` | بتفحص الـ hash والمهلة، وبتحوّل لـ `confirmed` أو `cancelled` |
| `has_permission(p)` | للـ RLS: الموظف الحالي عنده الصلاحية؟ (`owner` دايمًا آه) |

---

## الصلاحيات (RLS): الملخص
| | زائر | مريض مسجّل | استقبال (افتراضي) | `medical` | `finance` | owner |
|---|---|---|---|---|---|---|
| العيادات، الخدمات، الأطباء، الأسئلة (الظاهر) | قراءة | قراءة | قراءة | قراءة | قراءة | كل إشي |
| الدوام والإجازات | عبر دالة الأوقات بس | نفسه | قراءة | — | — | كل إشي (`settings`) |
| المواعيد | ⛔ (بيحجز عبر الدالة) | مواعيده بس | كل إشي | — | — | كل إشي |
| المرضى (البيانات الأساسية) | ⛔ | سطره بس | كل إشي | — | — | كل إشي |
| `visits`، `procedures` | ⛔ | ⛔ (النسخة الأولى) | ⛔ | قراءة وكتابة | تكلفة الإجراء بس (view) | كل إشي |
| `payments`، `expenses` | ⛔ | ⛔ | ⛔ | — | قراءة وكتابة | كل إشي |
| `staff`، `clinic_settings` (الخاص) | ⛔ | ⛔ | ⛔ | — | — | كل إشي |
| `push_subscriptions` | ⛔ | ⛔ | أجهزته بس | أجهزته بس | أجهزته بس | أجهزته بس |
| `medical_access_log` | ⛔ | ⛔ | ⛔ | — | — | قراءة |

---

## اختبارات لازم تكون (`npm run test:db`)
- الزائر ما بيقدر يقرأ مواعيد غيره، ولا يكتب بـ `appointments` مباشرة.
- حجز بيوم العيادة مسكّرة فيه (مثلًا المغيّر يوم السبت)، أو برّا الدوام، أو بإجازة، أو أقرب من `min_notice_hours` ← مرفوض.
- خدمة مش موجودة بالعيادة المختارة ← مرفوض.
- حجزين بنفس الوقت لنفس الطبيب، حتى بعيادتين مختلفتين ← واحد بس بينجح.
- الوقت المقترح بيمسك الوقت، و token غلط أو منتهي ← `proposal_expired`.
- الاستقبال **ما بيقدر** يقرأ `visits` ولا `payments`، حتى بـ API مباشر.
- موظف بـ `finance` بيشوف الدفعات بس مش الملاحظات الطبية.
- كل فتح لـ `getPatientFile` بقسم طبي بينسجّل بـ `medical_access_log`.
- المتبقي على المريض صح بعد إجراءات ودفعات.
- نفس الرقم فوق الحد ← `rate_limited`.
- الأوقات صح حول تغيير التوقيت الصيفي (`Asia/Hebron`).
