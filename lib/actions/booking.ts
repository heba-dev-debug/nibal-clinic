"use server";

// Booking Server Actions (tasks 3.4, 1.5). The browser calls these; the server decides what is free (D-30).
import { newRequestMessage, pushToStaff } from "@/lib/notify/push";
import { getAvailableSlots, getOpenDays } from "@/lib/queries";
import { createPublicClient } from "@/lib/supabase/public";
import type { Slot } from "@/lib/queries/types";
import type { ActionErrorCode, ActionResult, BookAppointmentInput, BookAppointmentResult } from "./types";

// What the patient reads for each refusal of book_appointment() (1.6).
const BOOKING_ERRORS: Partial<Record<ActionErrorCode, string>> = {
  invalid_input: "تأكّد من الاسم والملاحظة، من فضلك.",
  invalid_phone: "اكتب رقم الموبايل مع مقدّمة الدولة، مثلًا ‎+970 59…",
  slot_taken: "هذا الوقت انحجز قبل لحظات. اختر وقتًا آخر، من فضلك.",
  outside_hours: "هذا الوقت لم يعد متاحًا. اختر وقتًا آخر، من فضلك.",
  too_soon: "هذا الوقت قريب جدًا. اختر وقتًا لاحقًا، من فضلك.",
  too_far: "هذا الموعد بعيد جدًا. اختر يومًا أقرب، من فضلك.",
  rate_limited: "لديك عدة طلبات مواعيد قادمة بهذا الرقم. تواصل مع العيادة عبر واتساب إذا احتجت موعدًا آخر.",
};
const UNKNOWN = "صار خطأ غير متوقع. حاول مرة أخرى، أو تواصل مع العيادة عبر واتساب.";

type BookingAnswer =
  | { ok: true; number: number; starts_at: string; clinic_name: string; access_token: string }
  | { ok: false; error: ActionErrorCode };

export async function bookAppointment(input: BookAppointmentInput): Promise<ActionResult<BookAppointmentResult>> {
  const { data, error } = await createPublicClient().rpc("book_appointment", {
    p_clinic_id: input.clinicId,
    p_service_id: input.serviceId,
    p_starts_at: input.startsAt,
    p_full_name: input.patient.name,
    p_phone: input.patient.phone,
    p_note: input.patient.note ?? undefined,
    p_doctor_id: input.doctorId ?? undefined,
  });
  if (error || !data) {
    console.error("book_appointment failed", error);
    return { ok: false, error: { code: "unknown", message: UNKNOWN } };
  }
  const answer = data as BookingAnswer;
  if (!answer.ok) {
    return { ok: false, error: { code: answer.error, message: BOOKING_ERRORS[answer.error] ?? UNKNOWN } };
  }
  // D-26: a notification on the doctor's phone. Awaited (at most 3 s) rather than after(): on Cloudflare, work left
  // after the reply can be cut off, and then the doctor never hears of the request. pushToStaff never throws.
  await Promise.race([
    pushToStaff(newRequestMessage({ number: answer.number, startsAt: answer.starts_at, clinicName: answer.clinic_name, patientName: input.patient.name.trim() })),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
  // TODO(3.9): answer.access_token goes into the patient's WhatsApp message.
  return { ok: true, data: { number: answer.number, startsAt: answer.starts_at, clinicName: answer.clinic_name, status: "requested" } };
}

/** For the day picker in /book (Client Component). */
export async function fetchOpenDays(opts: { clinicId: string; serviceId: string; days?: number }): Promise<{ date: string; open: boolean }[]> {
  return getOpenDays(opts);
}

/** For the time buttons in /book (Client Component). */
export async function fetchAvailableSlots(opts: { clinicId: string; serviceId: string; date: string }): Promise<Slot[]> {
  return getAvailableSlots(opts);
}
