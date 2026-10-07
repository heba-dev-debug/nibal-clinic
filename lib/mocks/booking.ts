// MOCK until #25 / #80 (tasks 1.5, 1.6, 3.4) — replace with getOpenDays(), getAvailableSlots() and
// bookAppointment() from @/lib/queries and @/lib/actions. In the real app the SERVER decides which times
// are free (D-30); this file only fakes those answers so the booking screens can be built.
import { mockClinics } from "./clinics";
import { mockDoctors } from "./doctors";
import type { ActionResult, BookAppointmentInput, BookAppointmentResult, Slot } from "./types";

const TZ = "Asia/Hebron";

/** Minutes Asia/Hebron is ahead of UTC at a given moment (summer time aware). */
function hebronOffsetMinutes(at: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(at).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** "2026-10-10" + 9:30 in Hebron → ISO in UTC. */
export function hebronToIso(date: string, hour: number, minute: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, hour, minute);
  return new Date(guess - hebronOffsetMinutes(new Date(guess)) * 60000).toISOString();
}

/** Today in Hebron as "YYYY-MM-DD". */
export function hebronToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

// Some times look "already booked" so the screens show realistic gaps.
function looksTaken(date: string, hour: number, minute: number): boolean {
  let h = 0;
  for (const ch of `${date}${hour}${minute}`) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return h % 4 === 0;
}

export function getAvailableSlots(opts: { clinicId: string; serviceId: string; date: string }): Slot[] {
  const clinic = mockClinics.find((c) => c.id === opts.clinicId);
  if (!clinic || !clinic.days.includes(weekday(opts.date))) return [];
  const doctor = mockDoctors[0];
  const earliest = Date.now() + 2 * 3600_000; // min_notice_hours = 2
  const slots: Slot[] = [];
  for (let mins = 9 * 60; mins < 16 * 60; mins += 30) {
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
