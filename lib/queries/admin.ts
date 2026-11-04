// The read side of the dashboard contract (task 1.12, docs/DATABASE.md). Dashboard pages import from
// "@/lib/queries/admin" only. Every function checks the permission first (requirePermission), and the database
// checks it again through RLS (D-27): a missing permission never shows data, it throws ForbiddenError.
// Sections that need another permission come back null (D-27): money without `finance`, notes without `medical`.
import "server-only";

import { can, requirePermission } from "@/lib/auth/staff";
import { when } from "@/lib/messages";
import { listBills } from "@/lib/finance/bills";
import { createClient } from "@/lib/supabase/server";
import { addDays, hebronDay, hebronToIso, hebronToday } from "./time";
import type {
  AdminAppointment, AppointmentStatus, Bill, BookingRules, DoctorAdmin, GalleryAdminItem, RecurringExpense, Cashbox, DashboardStats, DoctorOption, DoctorSession, Expense,
  FinanceSummary, PatientFile, PatientSummary, Payment, SearchHit, ServiceAdmin, Staff, StaffMember, TimeOffItem,
  Visit, VisitingDoctor,
} from "./types";

export { getStaff } from "@/lib/auth/staff";

// ---------- helpers ----------

function must<T>(result: { data: T; error: { message: string } | null }, what: string): NonNullable<T> {
  if (result.error || result.data == null) throw new Error(`Couldn't read ${what}: ${result.error?.message ?? "no data"}`);
  return result.data as NonNullable<T>;
}

/** The clinics this person may see: the one asked for, else the ones they work in (empty = both, D-25). */
function clinicScope(staff: Staff, clinicId?: string): string[] | null {
  if (clinicId) return [clinicId];
  return staff.clinicIds.length ? staff.clinicIds : null;
}

const money = (n: number | string | null | undefined) => Number(n ?? 0);

/** Search text safe to put inside a PostgREST filter: no commas, brackets or wildcards of its own. */
const safe = (s: string) => s.replace(/[,()%*:."\\]/g, " ").trim();

export const APPOINTMENT_COLUMNS =
  "id, number, starts_at, ends_at, clinic_id, service_id, status, source, patient_note, patient_notified_at, cancelled_by, " +
  "clinics (name), services (name), doctors (name), patients (id, full_name, phone)";

type AppointmentRow = {
  id: string; number: number; starts_at: string; ends_at: string; clinic_id: string; service_id: string; status: AppointmentStatus;
  source: AdminAppointment["source"]; patient_note: string | null; patient_notified_at: string | null;
  cancelled_by: string | null; clinics: { name: string } | null; services: { name: unknown } | null;
  doctors: { name: string } | null; patients: { id: string; full_name: string; phone: string } | null;
};

// Only these changes need a WhatsApp message to the patient (D-26). A patient's own cancel doesn't.
const NEEDS_MESSAGE: AppointmentStatus[] = ["confirmed", "proposed", "rejected", "cancelled"];

export function toAdminAppointment(r: AppointmentRow): AdminAppointment {
  const needsMessage = NEEDS_MESSAGE.includes(r.status) && r.cancelled_by !== "patient";
  return {
    patientNotified: !needsMessage || r.patient_notified_at != null,
    id: r.id,
    number: r.number,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    clinicId: r.clinic_id,
    clinicName: r.clinics?.name ?? "",
    serviceId: r.service_id,
    serviceName: (r.services?.name as { ar?: string } | null)?.ar ?? "",
    doctorName: r.doctors?.name ?? "",
    patient: { id: r.patients?.id ?? "", name: r.patients?.full_name ?? "", phone: r.patients?.phone ?? "" },
    status: r.status,
    source: r.source,
    patientNote: r.patient_note,
  };
}

type AppointmentFilter = { clinicId?: string; from?: string; to?: string; status?: AppointmentStatus[]; patientId?: string };

async function listAppointments(staff: Staff, f: AppointmentFilter, order: "asc" | "desc" = "asc"): Promise<AdminAppointment[]> {
  const supabase = await createClient();
  let q = supabase.from("appointments").select(APPOINTMENT_COLUMNS).order("starts_at", { ascending: order === "asc" });
  const clinics = clinicScope(staff, f.clinicId);
  if (clinics) q = q.in("clinic_id", clinics);
  if (f.from) q = q.gte("starts_at", f.from);
  if (f.to) q = q.lt("starts_at", f.to);
  if (f.status) q = q.in("status", f.status);
  if (f.patientId) q = q.eq("patient_id", f.patientId);
  const rows = must(await q, "appointments") as unknown as AppointmentRow[];
  return rows.map(toAdminAppointment);
}

// ---------- appointments (5.2–5.5, 5.17–5.19) ----------

export async function getAppointments(opts: AppointmentFilter = {}): Promise<AdminAppointment[]> {
  const staff = await requirePermission("appointments");
  return listAppointments(staff, opts);
}

/** New requests, and proposals still waiting for the patient. */
export async function getRequests(opts: { clinicId?: string } = {}): Promise<AdminAppointment[]> {
  const staff = await requirePermission("appointments");
  return listAppointments(staff, { clinicId: opts.clinicId, status: ["requested", "proposed"] });
}

/** "يومي" (5.18): today's appointments in order, without the cancelled or rejected ones. */
export async function getToday(opts: { clinicId?: string } = {}): Promise<AdminAppointment[]> {
  const staff = await requirePermission("appointments");
  return listAppointments(staff, {
    clinicId: opts.clinicId, ...hebronDay(0), status: ["requested", "proposed", "confirmed", "arrived", "completed", "no_show"],
  });
}

/** Tomorrow's confirmed appointments (5.19), with whether the reminder already went (they stay on the list, ticked). */
export async function getTomorrowReminders(opts: { clinicId?: string } = {}): Promise<(AdminAppointment & { reminded: boolean })[]> {
  const staff = await requirePermission("appointments");
  const supabase = await createClient();
  const { from, to } = hebronDay(1);
  let q = supabase.from("appointments").select(`${APPOINTMENT_COLUMNS}, reminded_at`)
    .eq("status", "confirmed").gte("starts_at", from).lt("starts_at", to).order("starts_at");
  const clinics = clinicScope(staff, opts.clinicId);
  if (clinics) q = q.in("clinic_id", clinics);
  return (must(await q, "reminders") as unknown as (AppointmentRow & { reminded_at: string | null })[])
    .map((r) => ({ ...toAdminAppointment(r), reminded: !!r.reminded_at }));
}

/** What closing these hours would touch (5.17): open requests, proposals and confirmed appointments. */
export async function getAffectedAppointments(opts: { clinicId?: string; startsAt: string; endsAt: string }): Promise<AdminAppointment[]> {
  const staff = await requirePermission("appointments");
  return listAppointments(staff, {
    clinicId: opts.clinicId, from: opts.startsAt, to: opts.endsAt, status: ["requested", "proposed", "confirmed"],
  });
}

export async function getDashboard(opts: { clinicId?: string } = {}): Promise<DashboardStats> {
  const staff = await requirePermission("appointments");
  const supabase = await createClient();
  const clinics = clinicScope(staff, opts.clinicId);
  const tomorrow = hebronDay(1).from;

  let requests = supabase.from("appointments").select("id", { count: "exact", head: true }).eq("status", "requested");
  let upcoming = supabase.from("appointments").select("id", { count: "exact", head: true })
    .in("status", ["requested", "proposed", "confirmed"]).gte("starts_at", tomorrow);
  let patients = supabase.from("appointments").select("patient_id");
  if (clinics) {
    requests = requests.in("clinic_id", clinics);
    upcoming = upcoming.in("clinic_id", clinics);
    patients = patients.in("clinic_id", clinics);
  }

  const [today, r, u, p, finance] = await Promise.all([
    getToday(opts),
    requests,
    upcoming,
    patients,
    can(staff, "finance") ? moneyNumbers(clinics) : Promise.resolve(null),
  ]);
  return {
    today,
    newRequests: r.count ?? 0,
    upcomingCount: u.count ?? 0,
    patientsCount: new Set((p.data ?? []).map((x) => x.patient_id)).size,
    dueTotal: finance?.due ?? null,
    paidThisMonth: finance?.paidThisMonth ?? null,
  };
}

async function moneyNumbers(clinics: string[] | null): Promise<{ due: number; paidThisMonth: number }> {
  const supabase = await createClient();
  let days = supabase.from("finance_by_day").select("revenue").gte("day", hebronToday().slice(0, 8) + "01");
  if (clinics) days = days.in("clinic_id", clinics);
  const [balances, month] = await Promise.all([
    supabase.from("patient_balances").select("balance").gt("balance", 0),
    days,
  ]);
  return {
    due: (must(balances, "balances")).reduce((s, b) => s + money(b.balance), 0),
    paidThisMonth: (must(month, "this month")).reduce((s, d) => s + money(d.revenue), 0),
  };
}

// ---------- patients (5.6, 5.7, 1.14) ----------

export async function getPatients(opts: { search?: string; clinicId?: string } = {}): Promise<PatientSummary[]> {
  const staff = await requirePermission("patients");
  const supabase = await createClient();
  let q = supabase.from("patients").select("id, full_name, phone, appointments (starts_at, status, clinic_id)").order("full_name");
  const search = safe(opts.search ?? "");
  if (search) {
    const digits = search.replace(/\D/g, "").replace(/^0/, "");
    q = digits.length > 2 ? q.or(`full_name.ilike.%${search}%,phone.ilike.%${digits}%`) : q.ilike("full_name", `%${search}%`);
  }
  const rows = must(await q, "patients");
  const clinics = clinicScope(staff, opts.clinicId);
  const balances = can(staff, "finance") ? await balanceMap() : null;

  return rows.flatMap((p) => {
    const appts = p.appointments.filter((a) => !clinics || clinics.includes(a.clinic_id));
    // a clinic filter keeps only the patients who came to that clinic
    if (clinics && appts.length === 0) return [];
    const done = appts.filter((a) => a.status === "completed").map((a) => a.starts_at).sort();
    return [{
      id: p.id,
      name: p.full_name,
      phone: p.phone,
      appointmentsCount: appts.length,
      lastVisit: done.at(-1) ?? null,
      noShowCount: appts.filter((a) => a.status === "no_show").length,
      balance: balances ? balances.get(p.id) ?? 0 : null,
    }];
  });
}

async function balanceMap(): Promise<Map<string, number>> {
  const supabase = await createClient();
  const rows = must(await supabase.from("patient_balances").select("patient_id, balance"), "balances");
  return new Map(rows.map((b) => [b.patient_id!, money(b.balance)]));
}

/** The whole file. Visits only with `medical` (and the view is logged, D-13); money only with `finance`. */
export async function getPatientFile(patientId: string): Promise<PatientFile | null> {
  const staff = await requirePermission("patients");
  const supabase = await createClient();
  const { data: patient, error } = await supabase
    .from("patients").select("id, full_name, phone, birth_date, general_notes").eq("id", patientId).maybeSingle();
  if (error) throw new Error(`Couldn't read the patient: ${error.message}`);
  if (!patient) return null;

  const [appointments, visits, finance] = await Promise.all([
    can(staff, "appointments") ? listAppointments(staff, { patientId }, "desc") : Promise.resolve([]),
    can(staff, "medical") ? medicalVisits(patientId) : Promise.resolve(null),
    can(staff, "finance") ? patientMoney(patientId) : Promise.resolve(null),
  ]);
  return {
    patient: {
      id: patient.id, name: patient.full_name, phone: patient.phone, birthDate: patient.birth_date, generalNotes: patient.general_notes,
    },
    appointments,
    visits,
    finance,
  };
}

async function medicalVisits(patientId: string): Promise<Visit[]> {
  const supabase = await createClient();
  // D-13: every opening of the medical part is logged. Refused without `medical`.
  const logged = await supabase.rpc("log_medical_view" as never, { p_patient_id: patientId } as never);
  if (logged.error) throw new Error(`Couldn't log the medical view: ${logged.error.message}`);

  const rows = must(
    await supabase
      .from("visits")
      .select(
        "id, visit_date, diagnosis, medical_notes, treatment_plan, clinics (name), doctors (name), " +
          "procedures (id, tooth, description, cost, status, services (name))",
      )
      .eq("patient_id", patientId)
      .order("visit_date", { ascending: false }),
    "visits",
  ) as unknown as {
    id: string; visit_date: string; diagnosis: string | null; medical_notes: string | null; treatment_plan: string | null;
    clinics: { name: string } | null; doctors: { name: string } | null;
    procedures: { id: string; tooth: number | null; description: string; cost: number | string; status: "planned" | "done"; services: { name: unknown } | null }[];
  }[];
  return rows.map((v) => ({
    id: v.id,
    date: v.visit_date,
    clinicName: v.clinics?.name ?? "",
    doctorName: v.doctors?.name ?? "",
    diagnosis: v.diagnosis,
    medicalNotes: v.medical_notes,
    treatmentPlan: v.treatment_plan,
    procedures: v.procedures.map((p) => ({
      id: p.id,
      serviceName: (p.services?.name as { ar?: string } | null)?.ar ?? p.description,
      tooth: p.tooth == null ? null : String(p.tooth),
      description: p.description,
      cost: money(p.cost),
      status: p.status,
    })),
  }));
}

async function patientMoney(patientId: string): Promise<NonNullable<PatientFile["finance"]>> {
  const supabase = await createClient();
  const [balance, payments] = await Promise.all([
    supabase.from("patient_balances").select("total_cost, total_paid, balance").eq("patient_id", patientId).maybeSingle(),
    supabase.from("payments").select("id, paid_at, amount, method, note, clinics (name)").eq("patient_id", patientId)
      .order("paid_at", { ascending: false }),
  ]);
  if (balance.error) throw new Error(`Couldn't read the balance: ${balance.error.message}`);
  return {
    totalCost: money(balance.data?.total_cost),
    totalPaid: money(balance.data?.total_paid),
    balance: money(balance.data?.balance),
    payments: must(payments, "payments").map(toPayment),
  };
}

function toPayment(p: { id: string; paid_at: string; amount: number | string; method: Payment["method"]; note: string | null; clinics: { name: string } | null }): Payment {
  return { id: p.id, paidAt: p.paid_at, amount: money(p.amount), method: p.method, clinicName: p.clinics?.name ?? "", note: p.note };
}

// ---------- money (5.8, 5.21) ----------

/** "YYYY-MM" → the Hebron days of that month. Default: this month. */
function monthRange(month?: string): { from: string; to: string } {
  const start = `${month ?? hebronToday().slice(0, 7)}-01`;
  const [y, m] = start.split("-").map(Number);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  return { from: start, to: next };
}

export async function getExpenses(opts: { clinicId?: string; month?: string } = {}): Promise<Expense[]> {
  const staff = await requirePermission("finance");
  const supabase = await createClient();
  const { from, to } = monthRange(opts.month);
  let q = supabase.from("expenses").select("id, clinic_id, spent_at, category, amount, note, kind, clinics (name)")
    .gte("spent_at", hebronToIso(from)).lt("spent_at", hebronToIso(to)).order("spent_at", { ascending: false });
  const clinics = clinicScope(staff, opts.clinicId);
  if (clinics) q = q.in("clinic_id", clinics);
  return must(await q, "expenses").map((e) => ({
    id: e.id, clinicId: e.clinic_id, clinicName: e.clinics?.name ?? "", spentAt: e.spent_at, category: e.category,
    amount: money(e.amount), note: e.note, kind: e.kind === "income" ? "income" : "expense",
  }));
}

export async function getFinance(opts: { clinicId?: string; month?: string } = {}): Promise<FinanceSummary> {
  const staff = await requirePermission("finance");
  const supabase = await createClient();
  const { from, to } = monthRange(opts.month);
  const clinics = clinicScope(staff, opts.clinicId);
  let days = supabase.from("finance_by_day").select("clinic_id, revenue, expenses").gte("day", from).lt("day", to);
  let names = supabase.from("clinics").select("id, name").order("sort");
  if (clinics) {
    days = days.in("clinic_id", clinics);
    names = names.in("id", clinics);
  }
  const [d, n, due] = await Promise.all([days, names, supabase.from("patient_balances").select("balance").gt("balance", 0)]);
  const rows = must(d, "money by day");
  const byClinic = must(n, "clinics").map((c) => {
    const mine = rows.filter((r) => r.clinic_id === c.id);
    return {
      clinicId: c.id,
      clinicName: c.name,
      revenue: mine.reduce((s, r) => s + money(r.revenue), 0),
      expenses: mine.reduce((s, r) => s + money(r.expenses), 0),
    };
  });
  const revenue = byClinic.reduce((s, c) => s + c.revenue, 0);
  const expenses = byClinic.reduce((s, c) => s + c.expenses, 0);
  return { revenue, expenses, net: revenue - expenses, due: must(due, "balances").reduce((s, b) => s + money(b.balance), 0), byClinic };
}

/** Patients who still owe money, the most first (5.21). */
export async function getDebtors(opts: { clinicId?: string } = {}): Promise<PatientSummary[]> {
  await requirePermission("finance");
  const supabase = await createClient();
  const rows = must(
    await supabase.from("patient_balances").select("patient_id, full_name, phone, balance, last_paid_at, first_done_on, debt_reminded_at").gt("balance", 0)
      .order("balance", { ascending: false }),
    "debtors",
  );
  // A clinic filter keeps the patients who paid or were seen there.
  let keep: Set<string> | null = null;
  if (opts.clinicId) {
    const seen = must(
      await supabase.from("appointments").select("patient_id").eq("clinic_id", opts.clinicId)
        .in("patient_id", rows.map((r) => r.patient_id!)),
      "clinic patients",
    );
    keep = new Set(seen.map((s) => s.patient_id));
  }
  return rows
    .filter((r) => !keep || keep.has(r.patient_id!))
    .map((r) => ({
      id: r.patient_id!, name: r.full_name!, phone: r.phone!, appointmentsCount: 0, lastVisit: null, noShowCount: 0,
      balance: money(r.balance),
      lastPaidAt: r.last_paid_at, owedSince: r.first_done_on, remindedAt: r.debt_reminded_at,
    }));
}

/** Today's money at the desk (5.21). */
export async function getCashbox(opts: { clinicId?: string; date?: string } = {}): Promise<Cashbox> {
  const staff = await requirePermission("finance");
  const supabase = await createClient();
  const day = opts.date ?? hebronToday();
  const from = hebronToIso(day);
  const to = hebronToIso(addDays(day, 1));
  const clinics = clinicScope(staff, opts.clinicId);
  let pays = supabase.from("payments").select("amount, method, clinics (name)").gte("paid_at", from).lt("paid_at", to);
  let spent = supabase.from("expenses").select("amount").gte("spent_at", from).lt("spent_at", to);
  if (clinics) {
    pays = pays.in("clinic_id", clinics);
    spent = spent.in("clinic_id", clinics);
  }
  const [p, e] = await Promise.all([pays, spent]);
  const rows = must(p, "today's payments").map((r) => ({ amount: money(r.amount), method: r.method, clinicName: r.clinics?.name ?? "" }));
  const sum = (xs: { amount: number }[]) => xs.reduce((s, x) => s + x.amount, 0);
  return {
    total: sum(rows),
    byMethod: (["cash", "card", "transfer", "other"] as const)
      .map((method) => ({ method, amount: sum(rows.filter((r) => r.method === method)) }))
      .filter((m) => m.amount > 0 || m.method === "cash"),
    byClinic: [...new Set(rows.map((r) => r.clinicName))].map((clinicName) => ({
      clinicName, amount: sum(rows.filter((r) => r.clinicName === clinicName)),
    })),
    expenses: sum(must(e, "today's expenses").map((x) => ({ amount: money(x.amount) }))),
  };
}

// ---------- staff and search (5.13, 5.22) ----------

export async function getStaffMembers(): Promise<StaffMember[]> {
  await requirePermission("owner");
  const supabase = await createClient();
  const rows = must(await supabase.from("staff").select("id, name, role, permissions, clinic_ids").eq("is_active", true).order("created_at"), "staff");
  return rows.map((s) => ({
    id: s.id, name: s.name, role: s.role, permissions: s.permissions as StaffMember["permissions"], clinicIds: s.clinic_ids,
  }));
}

/** Patients by name or phone, and an appointment by its number ("#1024"). */
export async function searchAdmin(q: string): Promise<SearchHit[]> {
  const staff = await requirePermission("patients");
  const query = safe(q);
  if (query.length < 2) return [];
  const supabase = await createClient();
  const digits = query.replace(/\D/g, "").replace(/^0/, "");

  const byNumber = /^#?\d{3,}$/.test(query) && can(staff, "appointments")
    ? must(
        await supabase.from("appointments").select("id, number, starts_at, patient_id, clinics (name), patients (full_name)")
          .eq("number", Number(query.replace("#", ""))),
        "appointment",
      )
    : [];
  let patients = supabase.from("patients").select("id, full_name, phone").limit(5);
  patients = digits.length > 2 ? patients.or(`full_name.ilike.%${query}%,phone.ilike.%${digits}%`) : patients.ilike("full_name", `%${query}%`);
  const people = must(await patients, "patients");

  return [
    ...byNumber.map((a): SearchHit => ({
      kind: "appointment", id: a.id, patientId: a.patient_id,
      title: `موعد #${a.number} · ${a.patients?.full_name ?? ""}`, subtitle: `${when(a.starts_at)} · ${a.clinics?.name ?? ""}`,
    })),
    ...people.map((p): SearchHit => ({ kind: "patient", id: p.id, title: p.full_name, subtitle: p.phone.replace(/^\+97[02]/, "0") })),
  ];
}

// ---------- settings (5.5, 5.7, 5.10, 5.15): `settings` permission ----------

/** Every service, hidden ones too, in the site's order. */
export async function getServicesAdmin(): Promise<ServiceAdmin[]> {
  await requirePermission("settings");
  const supabase = await createClient();
  const rows = must(
    await supabase
      .from("services")
      .select("id, slug, name, category, icon, short_description, description, duration_min, price_from, show_price, is_visible, clinic_services (clinic_id), doctor_services (doctor_id)")
      .order("sort"),
    "services",
  );
  return rows.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name as ServiceAdmin["name"],
    category: s.category,
    icon: s.icon,
    shortDescription: s.short_description,
    description: s.description,
    durationMin: s.duration_min,
    priceFrom: s.price_from == null ? null : money(s.price_from),
    showPrice: s.show_price,
    visible: s.is_visible,
    clinicIds: s.clinic_services.map((c) => c.clinic_id),
    doctorIds: s.doctor_services.map((d) => d.doctor_id),
  }));
}

export async function getDoctorOptions(): Promise<DoctorOption[]> {
  await requirePermission("settings");
  const supabase = await createClient();
  const rows = must(await supabase.from("doctors").select("id, name, is_visiting").order("sort"), "doctors");
  return rows.map((d) => ({ id: d.id, name: d.name, isVisiting: d.is_visiting }));
}

/** Every doctor, hidden ones too (5.6). */
export async function getDoctorsAdmin(): Promise<DoctorAdmin[]> {
  await requirePermission("settings");
  const supabase = await createClient();
  const rows = must(await supabase.from("doctors").select("id, name, title, bio, is_visiting, is_visible").order("sort"), "doctors");
  return rows.map((d) => ({ id: d.id, name: d.name, title: d.title, bio: d.bio, isVisiting: d.is_visiting, visible: d.is_visible }));
}

/** Visiting doctors (D-28) and the names of the services they do. */
export async function getVisitingDoctors(): Promise<VisitingDoctor[]> {
  await requirePermission("settings");
  const supabase = await createClient();
  const rows = must(
    await supabase.from("doctors").select("id, name, title, doctor_services (services (name))").eq("is_visiting", true).order("sort"),
    "visiting doctors",
  ) as unknown as { id: string; name: string; title: string; doctor_services: { services: { name: { ar: string } } | null }[] }[];
  return rows.map((d) => ({
    id: d.id, name: d.name, title: d.title,
    serviceNames: d.doctor_services.map((x) => x.services?.name.ar ?? "").filter(Boolean),
  }));
}

/** Upcoming visit days of every visiting doctor. */
export async function getDoctorSessions(): Promise<DoctorSession[]> {
  await requirePermission("settings");
  const supabase = await createClient();
  const rows = must(
    await supabase.from("doctor_sessions").select("id, doctor_id, clinic_id, date, starts, ends, clinics (name), doctors (name)")
      .gte("date", hebronToday()).order("date").order("starts"),
    "visit days",
  );
  return rows.map((s) => ({
    id: s.id, doctorId: s.doctor_id, clinicId: s.clinic_id, clinicName: s.clinics?.name ?? "", doctorName: s.doctors?.name ?? "",
    date: s.date, starts: s.starts.slice(0, 5), ends: s.ends.slice(0, 5),
  }));
}

/** Closed times that haven't ended yet. */
export async function getTimeOff(): Promise<TimeOffItem[]> {
  await requirePermission("settings");
  const supabase = await createClient();
  const rows = must(
    await supabase.from("time_off").select("id, clinic_id, starts_at, ends_at, reason, clinics (name)")
      .gt("ends_at", new Date().toISOString()).order("starts_at"),
    "time off",
  );
  return rows.map((t) => ({
    id: t.id, clinicId: t.clinic_id, clinicName: t.clinics?.name ?? null, startsAt: t.starts_at, endsAt: t.ends_at, reason: t.reason,
  }));
}

export async function getBookingRules(): Promise<BookingRules> {
  await requirePermission("settings");
  const supabase = await createClient();
  const s = must(
    await supabase.from("clinic_settings").select("min_notice_hours, max_days_ahead, proposal_hold_hours, cancel_before_hours").single(),
    "booking rules",
  );
  return {
    minNoticeHours: s.min_notice_hours, maxDaysAhead: s.max_days_ahead, proposalHoldHours: s.proposal_hold_hours, cancelBeforeHours: s.cancel_before_hours,
  };
}

// ---------- "حالاتنا" (5.23, D-19): `settings` ----------

/** Every case, hidden ones too, in the site's order. Photos are public URLs of the "gallery" bucket. */
export async function getGalleryAdmin(): Promise<GalleryAdminItem[]> {
  await requirePermission("settings");
  const supabase = await createClient();
  const rows = must(
    await supabase.from("gallery_items")
      .select("id, category, title, description, before_path, after_path, consent_confirmed, consent_note, is_visible").order("sort"),
    "cases",
  );
  const url = (path: string) => supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
  return rows.map((g) => ({
    id: g.id, category: g.category, title: g.title, description: g.description || null,
    beforeUrl: url(g.before_path), afterUrl: url(g.after_path),
    consentConfirmed: g.consent_confirmed, consentNote: g.consent_note, visible: g.is_visible,
  }));
}

// ---------- monthly bills (finance, second round) ----------

/** The fixed costs' bills of a month ("YYYY-MM", default this one), made on first look. */
export async function getBills(opts: { clinicId?: string; month?: string } = {}): Promise<Bill[]> {
  const staff = await requirePermission("finance");
  return listBills(await createClient(), opts.month ?? hebronToday().slice(0, 7), clinicScope(staff, opts.clinicId));
}

export async function getRecurringExpenses(): Promise<RecurringExpense[]> {
  await requirePermission("finance");
  const supabase = await createClient();
  const rows = must(
    await supabase.from("recurring_expenses").select("id, clinic_id, title, category, amount, due_day, is_active, clinics (name)")
      .order("is_active", { ascending: false }).order("due_day"),
    "fixed costs",
  );
  return rows.map((r) => ({
    id: r.id, clinicId: r.clinic_id, clinicName: r.clinics?.name ?? "", title: r.title, category: r.category,
    amount: money(r.amount), dueDay: r.due_day, active: r.is_active,
  }));
}

