"use server";

// The doctor's decisions on appointments (tasks 3.7, 5.3–5.5, 5.16, 5.18, 5.19; D-10, D-26, D-34).
// Every change the patient must hear about returns the ready WhatsApp message (patientMessage).
import { can, requirePermission } from "@/lib/auth/staff";
import { appointmentMessage, type MessageKind } from "@/lib/messages";
import type { AppointmentStatus, Payment } from "@/lib/queries/types";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, AppointmentActionResult } from "../types";
import { afterChange, fail, guarded, newToken, type DbAnswer } from "./shared";

async function decide(
  id: string,
  status: Exclude<AppointmentStatus, "proposed">,
  kind: MessageKind | null,
  reason?: string,
): Promise<ActionResult<AppointmentActionResult>> {
  return guarded("set_appointment_status", async () => {
    await requirePermission("appointments");
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("set_appointment_status", { p_id: id, p_status: status, p_reason: reason?.trim() || undefined });
    if (error) throw error;
    const answer = data as DbAnswer;
    if (!answer.ok) return fail(answer.error);
    // a rejected request has no appointment to open, so its message has no link
    const { appointment, token } = await afterChange(id, kind !== "reject");
    const text = kind ? appointmentMessage(appointment, kind, { reason, token }) : "";
    return { ok: true, data: { appointment, patientMessage: { phone: appointment.patient.phone, text } } };
  });
}

export async function acceptRequest(id: string) {
  return decide(id, "confirmed", "accept");
}

export async function rejectRequest(id: string, reason?: string) {
  return decide(id, "rejected", "reject", reason);
}

/** D-34: cancel any upcoming appointment; the optional reason goes into the patient's message. */
export async function cancelAppointment(id: string, reason?: string) {
  return decide(id, "cancelled", "cancel", reason);
}

/** Another time for a request or a confirmed appointment (D-10). The time must be free; it's held for the patient. */
export async function proposeNewTime(id: string, startsAt: string, doctorId?: string): Promise<ActionResult<AppointmentActionResult>> {
  return guarded("propose_new_time", async () => {
    await requirePermission("appointments");
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("propose_new_time", { p_id: id, p_starts_at: startsAt, p_doctor_id: doctorId });
    if (error) throw error;
    const answer = data as DbAnswer;
    if (!answer.ok) return fail(answer.error);
    // the private link answers the proposal too (respond_to_proposal accepts it), so one link is enough
    const { appointment, token } = await afterChange(id);
    return {
      ok: true,
      data: { appointment, patientMessage: { phone: appointment.patient.phone, text: appointmentMessage(appointment, "propose", { token }) } },
    };
  });
}

/** Arrived, done or didn't come ("يومي"). No message. */
export async function setStatus(id: string, status: "arrived" | "completed" | "no_show"): Promise<ActionResult<{ id: string; status: AppointmentStatus }>> {
  return guarded("set_appointment_status", async () => {
    await requirePermission("appointments");
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("set_appointment_status", { p_id: id, p_status: status });
    if (error) throw error;
    const answer = data as DbAnswer;
    return answer.ok ? { ok: true, data: { id, status } } : fail(answer.error);
  });
}

/** Done, and the money taken at the desk in the same step (5.18). The payment needs `finance`. */
export async function completeWithPayment(
  id: string,
  payment: { amount: number; method: Payment["method"] } | null,
): Promise<ActionResult<{ id: string }>> {
  return guarded("complete_with_payment", async () => {
    const staff = await requirePermission("appointments");
    if (payment && !(payment.amount >= 0)) return fail("invalid_input", "المبلغ غير صحيح.");
    if (payment && payment.amount > 0 && !can(staff, "finance")) return fail("forbidden");

    const done = await setStatus(id, "completed");
    if (!done.ok) return done;
    if (payment && payment.amount > 0) {
      const supabase = await createClient();
      const { data: a, error } = await supabase.from("appointments").select("patient_id, clinic_id").eq("id", id).single();
      if (error) throw error;
      const paid = await supabase.from("payments").insert({
        patient_id: a.patient_id, clinic_id: a.clinic_id, amount: payment.amount, method: payment.method,
      });
      if (paid.error) throw paid.error;
    }
    return { ok: true, data: { id } };
  });
}

/** D-34: remove an appointment added by mistake (the owner only). No message; the history keeps its number. */
export async function deleteAppointment(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("delete_appointment", async () => {
    await requirePermission("owner");
    const supabase = await createClient();
    const { error, count } = await supabase.from("appointments").delete({ count: "exact" }).eq("id", id);
    if (error) throw error;
    return count ? { ok: true, data: { id } } : fail("invalid_input", "الموعد غير موجود.");
  });
}

/** The doctor pressed "أرسل عبر واتساب" (D-26). */
export async function markPatientNotified(id: string): Promise<ActionResult<{ id: string }>> {
  return stamp(id, "patient_notified_at");
}

/** Tomorrow's reminder was sent (5.19). */
export async function markReminded(id: string): Promise<ActionResult<{ id: string }>> {
  return stamp(id, "reminded_at");
}

async function stamp(id: string, column: "patient_notified_at" | "reminded_at"): Promise<ActionResult<{ id: string }>> {
  return guarded(`mark ${column}`, async () => {
    await requirePermission("appointments");
    const supabase = await createClient();
    const now = new Date().toISOString();
    const { error, count } = await supabase.from("appointments").update(column === "reminded_at" ? { reminded_at: now } : { patient_notified_at: now }, { count: "exact" }).eq("id", id);
    if (error) throw error;
    return count ? { ok: true, data: { id } } : fail("invalid_input", "الموعد غير موجود.");
  });
}

/**
 * A booking by phone or at the desk (5.16, D-29): confirmed straight away (or arrived, at the desk), at any time the
 * doctor chooses. Only the database's no-double-booking rule applies. A new phone number creates the patient.
 */
export async function createManualAppointment(input: {
  patient: { id?: string; name: string; phone: string };
  clinicId: string;
  serviceId: string;
  startsAt: string;
  source: "phone" | "walk_in";
  note?: string; // shown to the doctor like a patient's own note (e.g. "ألم: …")
}): Promise<ActionResult<AppointmentActionResult>> {
  return guarded("create_manual_appointment", async () => {
    const staff = await requirePermission("appointments");
    const name = input.patient.name.trim();
    const phone = input.patient.phone.replace(/[\s-]/g, "");
    if (!input.clinicId || !input.serviceId || Number.isNaN(Date.parse(input.startsAt))) {
      return fail("invalid_input", "اختاري العيادة والخدمة والوقت.");
    }
    if (!input.patient.id && name.length < 2) return fail("invalid_input", "اكتبي اسم المريض.");
    if (!input.patient.id && !/^\+[0-9]{8,15}$/.test(phone)) return fail("invalid_phone");

    const supabase = await createClient();
    const patientId = input.patient.id ?? (await findOrAddPatient(name, phone));

    const { data: service, error: e1 } = await supabase.from("services").select("duration_min").eq("id", input.serviceId).single();
    if (e1) return fail("invalid_input", "اختاري الخدمة.");
    const doctorId = await doctorFor(input.serviceId, staff.doctorId);
    if (!doctorId) return fail("invalid_input", "ما في طبيب لهذه الخدمة. أضيفيه من الإعدادات.");

    const link = await newToken();
    const startsAt = new Date(input.startsAt);
    const status: AppointmentStatus = input.source === "walk_in" ? "arrived" : "confirmed";
    const { data: created, error } = await supabase
      .from("appointments")
      .insert({
        patient_id: patientId,
        clinic_id: input.clinicId,
        service_id: input.serviceId,
        doctor_id: doctorId,
        starts_at: startsAt.toISOString(),
        ends_at: new Date(startsAt.getTime() + service.duration_min * 60_000).toISOString(),
        status,
        source: input.source,
        patient_note: input.note?.trim().slice(0, 200) || null,
        access_token_hash: link.hash,
      })
      .select("id, number")
      .single();
    if (error?.code === "23P01") return fail("slot_taken");
    if (error) throw error;

    await supabase.from("appointment_events").insert({
      appointment_id: created.id, appointment_number: created.number, actor: staff.userId, action: "created", to_status: status,
    });
    const { appointment } = await afterChange(created.id, false);
    return {
      ok: true,
      data: {
        appointment,
        patientMessage: { phone: appointment.patient.phone, text: appointmentMessage(appointment, "manual", { token: link.token }) },
      },
    };
  });
}

/** One row per phone number (D-14): the existing patient, or a new one. */
async function findOrAddPatient(name: string, phone: string): Promise<string> {
  const supabase = await createClient();
  const { data: found } = await supabase.from("patients").select("id").eq("phone", phone).maybeSingle();
  if (found) return found.id;
  const { data, error } = await supabase.from("patients").insert({ full_name: name, phone }).select("id").single();
  if (error) throw error;
  return data.id;
}

/** Who does this service: the signed-in doctor if they do it, else a resident doctor, else a visiting one (D-28). */
async function doctorFor(serviceId: string, myDoctorId: string | null): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("doctor_services")
    .select("doctor_id, doctors!inner (is_visiting, sort)")
    .eq("service_id", serviceId);
  const rows = (data ?? []) as unknown as { doctor_id: string; doctors: { is_visiting: boolean; sort: number } }[];
  if (myDoctorId && rows.some((r) => r.doctor_id === myDoctorId)) return myDoctorId;
  rows.sort((a, b) => Number(a.doctors.is_visiting) - Number(b.doctors.is_visiting) || a.doctors.sort - b.doctors.sort);
  return rows[0]?.doctor_id ?? null;
}
