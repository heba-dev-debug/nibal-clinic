// What Server Actions accept and return (task 1.12, docs/DATABASE.md). `message` is Arabic, ready to show.
import type { AdminAppointment, ServiceAdmin } from "@/lib/queries/types";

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

// D-26: every dashboard action on an appointment returns the ready WhatsApp message for the patient.
export type PatientMessage = { phone: string; text: string };
export type AppointmentActionResult = { appointment: AdminAppointment; patientMessage: PatientMessage };

/** A service the doctor adds (no id) or edits (5.5). */
export type ServiceInput = Omit<ServiceAdmin, "id" | "slug"> & { id?: string };
