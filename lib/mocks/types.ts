// MOCK until #25 (task 1.12) and #80: copied from docs/DATABASE.md with the same names and fields.
// Delete this file when lib/queries/types.ts exists, and import from "@/lib/queries/types".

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

// lib/actions/types.ts in DATABASE.md
export type ActionErrorCode =
  | "not_implemented" | "invalid_input" | "invalid_phone"
  | "slot_taken" | "outside_hours" | "too_soon" | "too_far"
  | "rate_limited" | "proposal_expired" | "forbidden"
  | "phone_taken" | "wrong_credentials" | "unknown";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ActionErrorCode; message: string } };

export type BookAppointmentInput = {
  clinicId: string;
  serviceId: string;
  doctorId?: string;
  startsAt: string;
  patient: { name: string; phone: string; note?: string };
};

export type BookAppointmentResult = { number: number; startsAt: string; clinicName: string; status: "requested" };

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
