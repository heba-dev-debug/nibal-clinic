// MOCK until A's dashboard contract (BACKEND.md, week 4): copied from docs/DATABASE.md with the same names and fields.
// Delete when lib/queries/types.ts has them, and import from "@/lib/queries/types".
import type { AppointmentStatus } from "./types";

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

export type Expense = { id: string; clinicId: string; clinicName: string; spentAt: string; category: string; amount: number; note: string | null };

export type FinanceSummary = {
  revenue: number;
  expenses: number;
  net: number;
  due: number;
  byClinic: { clinicId: string; clinicName: string; revenue: number; expenses: number }[];
};

export type StaffMember = { id: string; name: string; role: StaffRole; permissions: Permission[]; clinicIds: string[] };

export type PatientMessage = { phone: string; text: string };
export type AppointmentActionResult = { appointment: AdminAppointment; patientMessage: PatientMessage };
