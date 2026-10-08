// MOCK until A's dashboard contract (week 4) — replace with lib/queries/admin/* and lib/actions/admin/*.
// Fake patients only (no real data, D-13). Deterministic so server and browser render the same thing.
import { SITE_URL } from "@/components/site-links";
import { mockClinics } from "./clinics";
import { mockServices } from "./services";
import { addDays, hebronToIso, hebronToday } from "./booking";
import type { ActionResult, AppointmentStatus } from "./types";
import type {
  AdminAppointment, AppointmentActionResult, DashboardStats, Expense, FinanceSummary,
  PatientFile, PatientSummary, Payment, StaffMember, Visit,
} from "./admin-types";

const DOCTOR = "الدكتورة نبال محاسنة";
const NAMES = [
  "سارة أحمد", "محمد خالد", "ليان يوسف", "أحمد سمير", "رهف محمود", "يزن عمر", "دانة سليم", "عمر ناصر",
  "جنى حسن", "كريم وليد", "ميس فادي", "علي رامي", "تالا إياد", "حمزة مازن", "نور باسل", "سلمى زياد",
];
export const mockPatients = NAMES.map((name, i) => ({
  id: `p${i + 1}`,
  name,
  phone: `+97059${String(1000000 + i * 7919).slice(0, 7)}`, // fake numbers
}));

// Small seeded random, so the same data comes out every time.
function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

function weekday(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function build(): AdminAppointment[] {
  const r = rand(42);
  const today = hebronToday();
  const list: AdminAppointment[] = [];
  let number = 980;
  for (let offset = -30; offset <= 14; offset++) {
    const date = addDays(today, offset);
    const clinic = mockClinics.find((c) => c.days.includes(weekday(date)));
    if (!clinic) continue; // Friday
    const count = offset === 0 ? 6 : 2 + Math.floor(r() * 4);
    const hours = [9, 10, 11, 12, 13, 14, 15].sort(() => r() - 0.5).slice(0, count).sort((a, b) => a - b);
    for (const hour of hours) {
      const service = mockServices[Math.floor(r() * mockServices.length)];
      const patient = mockPatients[Math.floor(r() * mockPatients.length)];
      const minute = r() < 0.5 ? 0 : 30;
      let status: AppointmentStatus;
      if (offset < 0) status = r() < 0.82 ? "completed" : r() < 0.5 ? "no_show" : "cancelled";
      else if (offset === 0) status = hour < 11 ? "completed" : hour < 12 ? "arrived" : "confirmed";
      else status = r() < 0.85 ? "confirmed" : "requested";
      const startsAt = hebronToIso(date, hour, minute);
      list.push({
        patientNotified: true, // a new request needs no message yet (D-26); the waiting proposal below does
        id: `ap${++number}`,
        number,
        startsAt,
        endsAt: new Date(new Date(startsAt).getTime() + service.durationMin * 60000).toISOString(),
        clinicId: clinic.id,
        clinicName: clinic.name,
        serviceId: service.id,
        serviceName: service.name.ar,
        doctorName: DOCTOR,
        patient,
        status,
        source: r() < 0.75 ? "web" : "phone",
        patientNote: status === "requested" && r() < 0.5 ? "أفضّل موعدًا صباحيًا إن أمكن." : null,
      });
    }
  }
  // one proposal waiting for the patient
  const waiting = list.find((a) => a.status === "requested");
  if (waiting) Object.assign(waiting, { status: "proposed", patientNotified: false });
  return list;
}

const ALL = build();
const inClinic = (clinicId?: string) => (a: { clinicId: string }) => !clinicId || a.clinicId === clinicId;

export async function getAppointments(opts: { clinicId?: string; from?: string; to?: string } = {}): Promise<AdminAppointment[]> {
  return ALL.filter(inClinic(opts.clinicId)).filter(
    (a) => (!opts.from || a.startsAt >= opts.from) && (!opts.to || a.startsAt < opts.to),
  );
}

export async function getRequests(opts: { clinicId?: string } = {}): Promise<AdminAppointment[]> {
  return ALL.filter(inClinic(opts.clinicId)).filter((a) => a.status === "requested" || a.status === "proposed");
}

export async function getDashboard(opts: { clinicId?: string } = {}): Promise<DashboardStats> {
  const today = hebronToday();
  const start = hebronToIso(today, 0, 0);
  const end = hebronToIso(addDays(today, 1), 0, 0);
  const mine = ALL.filter(inClinic(opts.clinicId));
  const balances = await getPatients({ clinicId: opts.clinicId });
  return {
    today: mine.filter((a) => a.startsAt >= start && a.startsAt < end && a.status !== "cancelled"),
    newRequests: mine.filter((a) => a.status === "requested").length,
    upcomingCount: mine.filter((a) => a.startsAt >= end && ["confirmed", "requested", "proposed"].includes(a.status)).length,
    patientsCount: new Set(mine.map((a) => a.patient.id)).size,
    dueTotal: balances.reduce((sum, p) => sum + (p.balance ?? 0), 0),
    paidThisMonth: 4850,
  };
}

// ---------- patients ----------
function costOf(serviceName: string) {
  return { "الفحص والاستشارة": 50, "تنظيف وعناية وقائية": 120, "حشوات وعناية باللثة": 150, "علاج العصب": 400, "التلبيس والجسور": 600, "تبييض وتجميل الابتسامة": 350 }[serviceName] ?? 100;
}

function paymentsFor(patientId: string): Payment[] {
  const done = ALL.filter((a) => a.patient.id === patientId && a.status === "completed");
  return done.slice(0, Math.max(0, done.length - (patientId.endsWith("3") || patientId.endsWith("7") ? 1 : 0))).map((a, i) => ({
    id: `pay-${a.id}`,
    paidAt: a.startsAt,
    amount: costOf(a.serviceName) - (i === 0 && patientId === "p2" ? 50 : 0),
    method: i % 3 === 0 ? "card" : "cash",
    clinicName: a.clinicName,
    note: null,
  }));
}

export async function getPatients(opts: { search?: string; clinicId?: string } = {}): Promise<PatientSummary[]> {
  const q = opts.search?.trim();
  return mockPatients
    .map((p) => {
      const appts = ALL.filter((a) => a.patient.id === p.id).filter(inClinic(opts.clinicId));
      const done = appts.filter((a) => a.status === "completed");
      const cost = done.reduce((s, a) => s + costOf(a.serviceName), 0);
      const paid = paymentsFor(p.id).reduce((s, x) => s + x.amount, 0);
      return {
        ...p,
        appointmentsCount: appts.length,
        lastVisit: done.at(-1)?.startsAt ?? null,
        noShowCount: appts.filter((a) => a.status === "no_show").length,
        balance: Math.max(0, cost - paid),
      };
    })
    .filter((p) => p.appointmentsCount > 0)
    .filter((p) => !q || p.name.includes(q) || p.phone.includes(q.replace(/^0/, "")));
}

export async function getPatientFile(patientId: string): Promise<PatientFile | null> {
  const patient = mockPatients.find((p) => p.id === patientId);
  if (!patient) return null;
  const appointments = ALL.filter((a) => a.patient.id === patientId);
  const visits: Visit[] = appointments
    .filter((a) => a.status === "completed")
    .reverse()
    .map((a, i) => ({
      id: `v-${a.id}`,
      date: a.startsAt,
      clinicName: a.clinicName,
      doctorName: a.doctorName,
      diagnosis: i === 0 ? "تسوّس سطحي في الضرس 36، والتهاب لثة خفيف." : "فحص دوري، لا مشكلات جديدة.",
      medicalNotes: i === 0 ? "حساسية خفيفة من البرد. لا أدوية دائمة." : null,
      treatmentPlan: i === 0 ? "حشوة للضرس 36، ثم تنظيف بعد أسبوعين، ومتابعة بعد ستة أشهر." : null,
      procedures: [{ id: `pr-${a.id}`, serviceName: a.serviceName, tooth: i === 0 ? "36" : null, description: null, cost: costOf(a.serviceName), status: "done" }],
    }));
  const payments = paymentsFor(patientId);
  const totalCost = visits.reduce((s, v) => s + v.procedures.reduce((t, p) => t + p.cost, 0), 0);
  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  return {
    patient: { ...patient, birthDate: null, generalNotes: patientId === "p1" ? "تفضّل المواعيد الصباحية." : null },
    appointments,
    visits,
    finance: { totalCost, totalPaid, balance: Math.max(0, totalCost - totalPaid), payments },
  };
}

// ---------- finance ----------
const EXPENSES: Expense[] = [
  { id: "e1", clinicId: "c1", clinicName: "عيادة دير أبو ضعيف", spentAt: hebronToIso(addDays(hebronToday(), -20), 10, 0), category: "إيجار", amount: 1200, note: null },
  { id: "e2", clinicId: "c2", clinicName: "عيادة المغيّر", spentAt: hebronToIso(addDays(hebronToday(), -18), 10, 0), category: "إيجار", amount: 900, note: null },
  { id: "e3", clinicId: "c1", clinicName: "عيادة دير أبو ضعيف", spentAt: hebronToIso(addDays(hebronToday(), -9), 12, 0), category: "مواد", amount: 640, note: "مواد حشوات وتعقيم" },
  { id: "e4", clinicId: "c2", clinicName: "عيادة المغيّر", spentAt: hebronToIso(addDays(hebronToday(), -4), 12, 0), category: "مواد", amount: 380, note: null },
  { id: "e5", clinicId: "c1", clinicName: "عيادة دير أبو ضعيف", spentAt: hebronToIso(addDays(hebronToday(), -2), 9, 0), category: "أخرى", amount: 150, note: "صيانة كرسي" },
];

export async function getExpenses(opts: { clinicId?: string } = {}): Promise<Expense[]> {
  return EXPENSES.filter(inClinic(opts.clinicId)).sort((a, b) => b.spentAt.localeCompare(a.spentAt));
}

export async function getFinance(opts: { clinicId?: string } = {}): Promise<FinanceSummary> {
  const byClinic = mockClinics.filter((c) => !opts.clinicId || c.id === opts.clinicId).map((c) => ({
    clinicId: c.id,
    clinicName: c.name,
    revenue: c.id === "c1" ? 3150 : 1700,
    expenses: EXPENSES.filter((e) => e.clinicId === c.id).reduce((s, e) => s + e.amount, 0),
  }));
  const revenue = byClinic.reduce((s, c) => s + c.revenue, 0);
  const expenses = byClinic.reduce((s, c) => s + c.expenses, 0);
  const due = (await getPatients({ clinicId: opts.clinicId })).reduce((s, p) => s + (p.balance ?? 0), 0);
  return { revenue, expenses, net: revenue - expenses, due, byClinic };
}

export async function getStaffMembers(): Promise<StaffMember[]> {
  return [
    { id: "st1", name: DOCTOR, role: "owner", permissions: ["appointments", "patients", "medical", "finance", "settings"], clinicIds: [] },
    { id: "st2", name: "موظفة الاستقبال", role: "reception", permissions: ["appointments", "patients"], clinicIds: [] },
  ];
}

// ---------- actions (each returns the ready WhatsApp message, D-26) ----------
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ar-PS-u-nu-latn", { timeZone: "Asia/Hebron", ...o }).format(new Date(iso));
const when = (iso: string) => `${fmt(iso, { weekday: "long", day: "numeric", month: "long" })} الساعة ${fmt(iso, { hour: "numeric", minute: "2-digit" })}`;

/** D-33: every message ends with the patient's private appointment link (sample tokens in the mock). */
export function appointmentLink(token = "demo") {
  return `
تفاصيل موعدك: ${SITE_URL}/a/${token}`;
}

function message(a: AdminAppointment, kind: "accept" | "reject" | "propose" | "cancel", extra = ""): string {
  return body(a, kind, extra) + (kind === "reject" ? "" : appointmentLink(kind === "propose" ? "demo-proposed" : kind === "cancel" ? "demo-cancelled" : "demo"));
}

function body(a: AdminAppointment, kind: "accept" | "reject" | "propose" | "cancel", extra: string): string {
  const first = a.patient.name.split(" ")[0];
  switch (kind) {
    case "accept":
      return `مرحبًا ${first}، تمّ تأكيد موعدك في ${a.clinicName} يوم ${when(a.startsAt)}. نراك قريبًا.`;
    case "reject":
      return `مرحبًا ${first}، نعتذر، لم نتمكّن من تأكيد موعدك يوم ${when(a.startsAt)}.${extra ? ` ${extra}` : ""} يسعدنا اختيار وقت آخر من الموقع.`;
    case "propose":
      return `مرحبًا ${first}، نقترح موعدًا بديلًا في ${a.clinicName} يوم ${when(a.startsAt)}. للموافقة أو طلب وقت آخر افتح الرابط.`;
    case "cancel":
      return `مرحبًا ${first}، نعتذر، تمّ إلغاء موعدك يوم ${when(a.startsAt)}${extra ? ` (${extra})` : ""}. يسعدنا اختيار وقت آخر، أو ردّ على هذه الرسالة.`;
  }
}

async function act(id: string, change: Partial<AdminAppointment>, kind: Parameters<typeof message>[1], extra?: string): Promise<ActionResult<AppointmentActionResult>> {
  await new Promise((r) => setTimeout(r, 400));
  const found = ALL.find((a) => a.id === id);
  if (!found) return { ok: false, error: { code: "invalid_input", message: "الموعد غير موجود." } };
  const appointment = { ...found, ...change, patientNotified: false };
  return { ok: true, data: { appointment, patientMessage: { phone: appointment.patient.phone, text: message(appointment, kind, extra) } } };
}

export const acceptRequest = (id: string) => act(id, { status: "confirmed" }, "accept");
export const rejectRequest = (id: string, reason?: string) => act(id, { status: "rejected" }, "reject", reason);
/** D-34: cancel any upcoming appointment; the optional reason goes into the patient's message. */
export const cancelAppointment = (id: string, reason?: string) => act(id, { status: "cancelled" }, "cancel", reason?.trim());
export function proposeNewTime(id: string, startsAt: string) {
  return act(id, { status: "proposed", startsAt }, "propose");
}

/** D-34: remove an appointment added by mistake. No message to the patient. */
export async function deleteAppointment(id: string): Promise<ActionResult<{ id: string }>> {
  await new Promise((r) => setTimeout(r, 300));
  return ALL.some((a) => a.id === id) || id.startsWith("ap-new-") ? { ok: true, data: { id } } : { ok: false, error: { code: "invalid_input", message: "الموعد غير موجود." } };
}

export async function setStatus(id: string, status: "arrived" | "completed" | "no_show"): Promise<ActionResult<{ id: string; status: AppointmentStatus }>> {
  await new Promise((r) => setTimeout(r, 300));
  return { ok: true, data: { id, status } };
}

export async function markPatientNotified(id: string): Promise<ActionResult<{ id: string }>> {
  return { ok: true, data: { id } };
}

export async function addPayment(input: { patientId: string; amount: number; method: Payment["method"]; note?: string }): Promise<ActionResult<Payment>> {
  await new Promise((r) => setTimeout(r, 400));
  if (!(input.amount > 0)) return { ok: false, error: { code: "invalid_input", message: "اكتب مبلغًا أكبر من صفر." } };
  return { ok: true, data: { id: `pay-new-${Date.now()}`, paidAt: new Date().toISOString(), amount: input.amount, method: input.method, clinicName: "عيادة دير أبو ضعيف", note: input.note ?? null } };
}

export async function addExpense(input: { clinicId: string; category: string; amount: number; note?: string }): Promise<ActionResult<Expense>> {
  await new Promise((r) => setTimeout(r, 400));
  if (!(input.amount > 0)) return { ok: false, error: { code: "invalid_input", message: "اكتب مبلغًا أكبر من صفر." } };
  const clinic = mockClinics.find((c) => c.id === input.clinicId)!;
  return { ok: true, data: { id: `e-new-${Date.now()}`, clinicId: clinic.id, clinicName: clinic.name, spentAt: new Date().toISOString(), category: input.category, amount: input.amount, note: input.note ?? null } };
}
