// MOCK until A's tasks 5.15-5.22 (#90-#97) — replace with lib/queries/admin/* and lib/actions/admin/tools.ts.
import { mockClinics } from "./clinics";
import { mockServices } from "./services";
import { SERVICE_DOCTOR, mockDoctors, mockSessions } from "./doctors";
import { addDays, hebronToIso, hebronToday } from "./dates";
import { appointmentLink, getAppointments, getPatients, mockPatients } from "./admin";
import type { ActionResult, Announcement, SiteContent, VisitingDay } from "./types";
import type { AdminAppointment, AppointmentActionResult, Payment, PatientSummary } from "./admin-types";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ar-PS-u-nu-latn", { timeZone: "Asia/Hebron", ...o }).format(new Date(iso));
const when = (iso: string) => `${fmt(iso, { weekday: "long", day: "numeric", month: "long" })} الساعة ${fmt(iso, { hour: "numeric", minute: "2-digit" })}`;
const first = (name: string) => name.split(" ")[0];
const dayRange = (offset: number) => {
  const d = addDays(hebronToday(), offset);
  return { from: hebronToIso(d, 0, 0), to: hebronToIso(addDays(d, 1), 0, 0) };
};

// ---------- 5.18 today ----------
export async function getToday(opts: { clinicId?: string } = {}): Promise<AdminAppointment[]> {
  const list = await getAppointments({ clinicId: opts.clinicId, ...dayRange(0) });
  return list.filter((a) => !["cancelled", "rejected"].includes(a.status));
}

export async function completeWithPayment(id: string, payment: { amount: number; method: Payment["method"] } | null): Promise<ActionResult<{ id: string }>> {
  await wait(400);
  if (payment && !(payment.amount >= 0)) return { ok: false, error: { code: "invalid_input", message: "المبلغ غير صحيح." } };
  return { ok: true, data: { id } };
}

// ---------- 5.19 tomorrow reminders ----------
export async function getTomorrowReminders(opts: { clinicId?: string } = {}): Promise<AdminAppointment[]> {
  const list = await getAppointments({ clinicId: opts.clinicId, ...dayRange(1) });
  return list.filter((a) => a.status === "confirmed");
}

export function reminderText(a: AdminAppointment): string {
  return `مرحبًا ${first(a.patient.name)}، نذكّرك بموعدك غدًا في ${a.clinicName}، ${when(a.startsAt)}. إذا تغيّر شيء، ردّ على هذه الرسالة.${appointmentLink()}`;
}

export async function markReminded(id: string): Promise<ActionResult<{ id: string }>> {
  return { ok: true, data: { id } };
}

// ---------- 5.17 close a day or hours ----------
export async function getAffectedAppointments(opts: { clinicId?: string; startsAt: string; endsAt: string }): Promise<AdminAppointment[]> {
  const list = await getAppointments({ clinicId: opts.clinicId, from: opts.startsAt, to: opts.endsAt });
  return list.filter((a) => ["requested", "proposed", "confirmed"].includes(a.status));
}

export async function closeTime(input: { clinicId?: string; startsAt: string; endsAt: string; reason: string; announce: boolean }): Promise<ActionResult<{ id: string }>> {
  await wait(400);
  if (input.endsAt <= input.startsAt) return { ok: false, error: { code: "invalid_input", message: "وقت النهاية لازم يكون بعد البداية." } };
  return { ok: true, data: { id: `off-${Date.now()}` } };
}

export function closureMessage(a: AdminAppointment, reason: string): string {
  return `مرحبًا ${first(a.patient.name)}، نعتذر، العيادة مغلقة ${when(a.startsAt)}${reason ? ` (${reason})` : ""}، لذلك أُلغي موعدك. يسعدنا اختيار وقت آخر من الموقع أو بالرد على هذه الرسالة.${appointmentLink("demo-cancelled")}`;
}

// ---------- 5.16 manual appointment ----------
export async function createManualAppointment(input: {
  patient: { id?: string; name: string; phone: string };
  clinicId: string;
  serviceId: string;
  startsAt: string;
  source: "phone" | "walk_in";
}): Promise<ActionResult<AppointmentActionResult>> {
  await wait(500);
  const clinic = mockClinics.find((c) => c.id === input.clinicId);
  const service = mockServices.find((s) => s.id === input.serviceId);
  if (!clinic || !service) return { ok: false, error: { code: "invalid_input", message: "اختاري العيادة والخدمة." } };
  if (input.patient.name.trim().length < 2) return { ok: false, error: { code: "invalid_input", message: "اكتبي اسم المريض." } };
  const doctor = mockDoctors.find((d) => d.id === (SERVICE_DOCTOR[service.id] ?? "d1"))!;
  const appointment: AdminAppointment = {
    patientNotified: false,
    id: `ap-new-${Date.now()}`,
    number: 2000 + Math.floor(Math.random() * 999),
    startsAt: input.startsAt,
    endsAt: new Date(new Date(input.startsAt).getTime() + service.durationMin * 60000).toISOString(),
    clinicId: clinic.id,
    clinicName: clinic.name,
    serviceId: service.id,
    serviceName: service.name.ar,
    doctorName: doctor.name,
    patient: { id: input.patient.id ?? `p-new-${Date.now()}`, name: input.patient.name.trim(), phone: input.patient.phone },
    status: input.source === "walk_in" ? "arrived" : "confirmed",
    source: input.source,
    patientNote: null,
  };
  return {
    ok: true,
    data: {
      appointment,
      patientMessage: { phone: input.patient.phone, text: `مرحبًا ${first(input.patient.name)}، تمّ تسجيل موعدك في ${clinic.name} ${when(input.startsAt)}. نراك قريبًا.${appointmentLink()}` },
    },
  };
}

export function patientsForPicker() {
  return mockPatients;
}

// ---------- 5.21 debtors and cashbox ----------
export async function getDebtors(opts: { clinicId?: string } = {}): Promise<PatientSummary[]> {
  return (await getPatients(opts)).filter((p) => (p.balance ?? 0) > 0).sort((a, b) => (b.balance ?? 0) - (a.balance ?? 0));
}

export function debtText(p: PatientSummary): string {
  return `مرحبًا ${first(p.name)}، نتمنّى أن تكون بخير. نودّ تذكيرك بلطف بمبلغ ${p.balance} شيكل متبقٍ من علاجك في عيادة الدكتورة نبال محاسنة. يمكنك تسديده في زيارتك القادمة. شكرًا لك.`;
}

export type Cashbox = { total: number; byMethod: { method: Payment["method"]; amount: number }[]; byClinic: { clinicName: string; amount: number }[]; expenses: number };

export async function getCashbox(opts: { clinicId?: string } = {}): Promise<Cashbox> {
  const done = (await getToday(opts)).filter((a) => a.status === "completed");
  const price = (name: string) => ({ "الفحص والاستشارة": 50, "تنظيف وعناية وقائية": 120, "حشوات وعناية باللثة": 150 } as Record<string, number>)[name] ?? 200;
  const rows = done.map((a, i) => ({ amount: price(a.serviceName), method: (i % 3 === 0 ? "card" : "cash") as Payment["method"], clinicName: a.clinicName }));
  const sum = (xs: { amount: number }[]) => xs.reduce((s, x) => s + x.amount, 0);
  return {
    total: sum(rows),
    byMethod: (["cash", "card"] as const).map((m) => ({ method: m, amount: sum(rows.filter((r) => r.method === m)) })),
    byClinic: [...new Set(rows.map((r) => r.clinicName))].map((n) => ({ clinicName: n, amount: sum(rows.filter((r) => r.clinicName === n)) })),
    expenses: 0,
  };
}

// ---------- 5.22 search ----------
export type SearchHit = { kind: "patient"; id: string; title: string; subtitle: string } | { kind: "appointment"; id: string; patientId: string; title: string; subtitle: string };

export async function searchAdmin(q: string): Promise<SearchHit[]> {
  const query = q.trim();
  if (query.length < 2) return [];
  const digits = query.replace(/\D/g, "").replace(/^0/, "");
  const patients = mockPatients
    .filter((p) => p.name.includes(query) || (digits.length > 2 && p.phone.includes(digits)))
    .slice(0, 5)
    .map((p): SearchHit => ({ kind: "patient", id: p.id, title: p.name, subtitle: p.phone.replace(/^\+97[02]/, "0") }));
  const appts = /^#?\d{3,}$/.test(query)
    ? (await getAppointments()).filter((a) => String(a.number) === query.replace("#", "")).map((a): SearchHit => ({
        kind: "appointment", id: a.id, patientId: a.patient.id, title: `موعد #${a.number} · ${a.patient.name}`, subtitle: `${when(a.startsAt)} · ${a.clinicName}`,
      }))
    : [];
  return [...appts, ...patients];
}

// ---------- 5.20 site content ----------
let content: SiteContent = {
  heroTitle: "ابتسامة صافية،",
  heroSubtitle: "في جوّ يبعث على الطمأنينة",
  heroText: "عناية بأسنانك، واهتمام بكل تفصيل. لأن راحتك هي البداية لابتسامة تثق بها.",
  aboutTitle: "أكثر من عناية بالأسنان، اهتمام بك أنت.",
  aboutText: "نعرف أن زيارة طبيب الأسنان قد تحمل بعض القلق. لذلك نؤمن بأن العناية الجيدة تبدأ بالاستماع، وبأن كل ابتسامة تستحق وقتها واهتمامها.",
};
let announcement: Announcement | null = null;

export async function getSiteContent(): Promise<SiteContent> {
  return content;
}
export async function saveSiteContent(next: SiteContent): Promise<ActionResult<SiteContent>> {
  await wait(400);
  content = next;
  return { ok: true, data: content };
}
export async function getAnnouncement(): Promise<Announcement | null> {
  return announcement;
}
export async function saveAnnouncement(next: { text: string; endsAt: string | null } | null): Promise<ActionResult<Announcement | null>> {
  await wait(300);
  announcement = next && next.text.trim() ? { id: "an1", text: next.text.trim(), endsAt: next.endsAt } : null;
  return { ok: true, data: announcement };
}

// ---------- 5.15 visiting doctors ----------
export async function getDoctorSessions(): Promise<(VisitingDay & { doctorId: string })[]> {
  return mockSessions();
}

export function visitingDoctors() {
  return mockDoctors.filter((d) => d.id !== "d1").map((d) => ({
    ...d,
    serviceNames: mockServices.filter((s) => SERVICE_DOCTOR[s.id] === d.id).map((s) => s.name.ar),
  }));
}
