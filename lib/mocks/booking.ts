// MOCK until #25 / #80 (tasks 1.5, 1.6, 3.4) — replace with getOpenDays(), getAvailableSlots() and
// bookAppointment() from @/lib/queries and @/lib/actions. In the real app the SERVER decides which times
// are free (D-30); this file only fakes those answers so the booking screens can be built.
import { mockClinics } from "./clinics";
import { SERVICE_DOCTOR, mockDoctors, mockSessions } from "./doctors";
import type { ActionResult, BookAppointmentInput, BookAppointmentResult, Slot } from "./types";

import { addDays, hebronToIso, hebronToday, weekday } from "./dates";

export { addDays, hebronToIso, hebronToday };

// Some times look "already booked" so the screens show realistic gaps.
function looksTaken(date: string, hour: number, minute: number): boolean {
  let h = 0;
  for (const ch of `${date}${hour}${minute}`) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return h % 4 === 0;
}

export function getAvailableSlots(opts: { clinicId: string; serviceId: string; date: string }): Slot[] {
  const clinic = mockClinics.find((c) => c.id === opts.clinicId);
  if (!clinic) return [];
  // Visiting doctor's services: only on their session dates at that clinic (D-28). Others: the clinic's weekly days.
  const visitingId = SERVICE_DOCTOR[opts.serviceId];
  let from = 9 * 60;
  let to = 16 * 60;
  if (visitingId) {
    const session = mockSessions().find((s) => s.doctorId === visitingId && s.clinicId === clinic.id && s.date === opts.date);
    if (!session) return [];
    const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    from = toMin(session.starts);
    to = toMin(session.ends);
  } else if (!clinic.days.includes(weekday(opts.date))) return [];
  const doctor = mockDoctors.find((d) => d.id === (visitingId ?? "d1"))!;
  const earliest = Date.now() + 2 * 3600_000; // min_notice_hours = 2
  const slots: Slot[] = [];
  for (let mins = from; mins < to; mins += 30) {
    const hour = Math.floor(mins / 60);
    const minute = mins % 60;
    if (looksTaken(opts.date, hour, minute)) continue;
    const startsAt = hebronToIso(opts.date, hour, minute);
    if (new Date(startsAt).getTime() < earliest) continue;
    slots.push({ startsAt, clinicId: clinic.id, doctorId: doctor.id, doctorName: doctor.name });
  }
  return slots;
}

/** Dates (next `days` days, from today) that still have at least one free time. */
export function getOpenDays(opts: { clinicId: string; serviceId: string; days?: number }): { date: string; open: boolean }[] {
  const today = hebronToday();
  return Array.from({ length: opts.days ?? 14 }, (_, i) => {
    const date = addDays(today, i);
    return { date, open: getAvailableSlots({ ...opts, date }).length > 0 };
  });
}

let nextNumber = 1042;

export async function bookAppointment(input: BookAppointmentInput): Promise<ActionResult<BookAppointmentResult>> {
  await new Promise((r) => setTimeout(r, 700));
  const clinic = mockClinics.find((c) => c.id === input.clinicId);
  if (!clinic) return { ok: false, error: { code: "invalid_input", message: "اختر العيادة من جديد، من فضلك." } };
  return {
    ok: true,
    data: { number: nextNumber++, startsAt: input.startsAt, clinicName: clinic.name, status: "requested" },
  };
}
