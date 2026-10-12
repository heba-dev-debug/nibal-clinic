// The contract between the site and the database (task 1.12, docs/DATABASE.md). Shapes only, no logic.
// Changing anything here is a `contract-change` PR (CONTRIBUTING.md).

export type LocalizedText = { ar: string; en?: string };

export type ClinicSettings = {
  name: string;
  phones: string[]; // with country code: "+970591234567"
  whatsapp: string; // the clinic's WhatsApp for patients
  heroTitle: string;
  heroSubtitle: string;
};

export type Clinic = {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string | null;
  mapUrl: string | null;
  phone: string | null;
  days: number[]; // 0 = Sunday … 6 = Saturday
  hoursText: string;
  opensAt: string; // "09:00" (for Google, D-25)
  closesAt: string; // "16:00"
};

export type ServiceCard = {
  id: string;
  slug: string;
  name: LocalizedText;
  category: string;
  icon: string | null; // lucide icon name
  shortDescription: string;
  durationMin: number;
  priceFrom: number | null;
  showPrice: boolean;
  clinicIds: string[];
};

export type ServiceDetail = ServiceCard & { description: string };

export type Faq = { id: string; question: string; answer: string };

export type DoctorCard = { id: string; slug: string; name: string; title: string; photoUrl: string | null };

export type Slot = { startsAt: string; clinicId: string; doctorId: string; doctorName: string }; // startsAt ISO

export type AppointmentStatus =
  | "requested" | "proposed" | "confirmed" | "rejected" | "cancelled" | "arrived" | "completed" | "no_show";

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
  previousStartsAt: string | null;
  proposalToken: string | null;
  canCancel: boolean;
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

export type SiteContent = { heroTitle: string; heroSubtitle: string; heroText: string; aboutTitle: string; aboutText: string };
export type Announcement = { id: string; text: string; endsAt: string | null };
export type VisitingDay = { date: string; clinicId: string; clinicName: string; doctorName: string; starts: string; ends: string };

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
  proposal: { token: string; requestedStartsAt: string } | null;
};

// D-19: a published before/after case. No patient name or link to the patient file.
export type GalleryItem = {
  id: string;
  category: string;
  title: string;
  description: string | null;
  beforeUrl: string;
  afterUrl: string;
};

export type Viewer =
  | { kind: "guest" }
  | { kind: "patient"; name: string }
  | { kind: "staff"; name: string; role: StaffRole; permissions: Permission[] };

// ---------- dashboard (D-27: parts come back null without the permission) ----------
export type StaffRole = "owner" | "doctor" | "reception";
export type Permission = "appointments" | "patients" | "medical" | "finance" | "settings";

export type AdminAppointment = {
  patientNotified: boolean; // D-26: was the patient messaged after the last change?
  id: string;
  number: number;
  startsAt: string;
  endsAt: string;
  clinicId: string;
  clinicName: string;
  serviceId: string;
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
  dueTotal: number | null;
  paidThisMonth: number | null;
};

export type PatientSummary = {
  id: string;
  name: string;
  phone: string;
  appointmentsCount: number;
  lastVisit: string | null;
  noShowCount: number;
  balance: number | null;
  /** Debtors list only: the last payment, the first done procedure, the last WhatsApp reminder. */
  lastPaidAt?: string | null;
  owedSince?: string | null;
  remindedAt?: string | null;
};

export type Procedure = {
  id: string;
  serviceName: string;
  tooth: string | null;
  description: string | null;
  cost: number;
  status: "planned" | "done";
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
  visits: Visit[] | null;
  finance: { totalCost: number; totalPaid: number; balance: number; payments: Payment[] } | null;
};

/** kind "income": money in from outside the patients ("إلها"), counted with the income. */
export type Expense = {
  id: string; clinicId: string; clinicName: string; spentAt: string; category: string; amount: number; note: string | null;
  kind?: "expense" | "income";
};

export const EXPENSE_CATEGORIES = ["إيجار", "مواد", "رواتب", "أجهزة وصيانة", "فواتير", "أخرى"] as const;
export const INCOME_CATEGORY = "دخل آخر";

/** A fixed monthly cost the doctor added once (rent, salaries…). */
export type RecurringExpense = {
  id: string; clinicId: string; clinicName: string; title: string; category: string; amount: number; dueDay: number; active: boolean;
};

/** This month's bill of a fixed cost: waiting, late (past its day, unpaid) or paid. */
export type Bill = {
  id: string; clinicId: string; clinicName: string; title: string; category: string; amount: number;
  dueDate: string; state: "waiting" | "late" | "paid"; expenseId: string | null;
};

/** "مواعيدي": the signed-in patient's own money, nothing medical. */
export type MyBalance = { totalCost: number; totalPaid: number; balance: number; payments: { paidAt: string; amount: number }[] };

export type FinanceSummary = {
  revenue: number;
  expenses: number;
  net: number;
  due: number;
  byClinic: { clinicId: string; clinicName: string; revenue: number; expenses: number }[];
};

export type StaffMember = { id: string; name: string; role: StaffRole; permissions: Permission[]; clinicIds: string[] };

/** The signed-in dashboard user (D-27). The owner has every permission whatever `permissions` says. */
export type Staff = {
  id: string;
  userId: string;
  name: string;
  role: StaffRole;
  permissions: Permission[];
  doctorId: string | null;
  clinicIds: string[]; // empty = both clinics
};

/** Today's money at the desk (5.21). */
export type Cashbox = {
  total: number;
  byMethod: { method: Payment["method"]; amount: number }[];
  byClinic: { clinicName: string; amount: number }[];
  expenses: number;
};

/** One line of the dashboard search (5.22). */
export type SearchHit =
  | { kind: "patient"; id: string; title: string; subtitle: string }
  | { kind: "appointment"; id: string; patientId: string; title: string; subtitle: string };

// ---------- settings (5.5, 5.7, 5.10, 5.15) ----------
/** A service as the doctor edits it: hidden ones too, and who performs it. */
export type ServiceAdmin = ServiceCard & { description: string; visible: boolean; doctorIds: string[] };
export type DoctorOption = { id: string; name: string; isVisiting: boolean };
/** A doctor as the settings edit them (5.6). The services they do are chosen per service (5.5). */
export type DoctorAdmin = DoctorOption & { title: string; bio: string; visible: boolean };
export type VisitingDoctor = { id: string; name: string; title: string; serviceNames: string[] };
export type DoctorSession = VisitingDay & { id: string; doctorId: string };
/** A closed time (5.7, 5.17). clinicId null = both clinics. */
export type TimeOffItem = { id: string; clinicId: string | null; clinicName: string | null; startsAt: string; endsAt: string; reason: string | null };
export type BookingRules = { minNoticeHours: number; maxDaysAhead: number; proposalHoldHours: number; cancelBeforeHours: number };

/** A case as the dashboard sees it (5.23, D-19): hidden ones too, with the consent. */
export type GalleryAdminItem = GalleryItem & { consentConfirmed: boolean; consentNote: string | null; visible: boolean };
