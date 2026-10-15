"use client";

// Everything the dashboard components *do* (accept, cancel, pay, search…), in one place (tasks 1.12, 3.7).
// The components call useAdminActions(), never a mock or an action file directly. By default they get the mocks,
// so /dev/admin-preview works without an account. The real /admin wraps the page in
// <AdminActionsProvider actions={liveAdminActions}> (admin-actions-live.ts), and every button saves for real.
import { createContext, useContext, type ReactNode } from "react";
import * as admin from "@/lib/mocks/admin";
import * as tools from "@/lib/mocks/admin-tools";
import * as booking from "@/lib/mocks/booking";
import type { ActionResult, AppointmentActionResult } from "@/lib/actions/types";
import type { AdminAppointment, AppointmentStatus, Bill, Expense, Payment, RecurringExpense, SearchHit, Slot, Visit } from "@/lib/queries/types";

type Result<T> = Promise<ActionResult<T>>;
type ProcedureInput = { serviceId?: string; tooth?: string; description?: string; cost?: number; done: boolean };

export type AdminActions = {
  // appointments (3.7, 5.3, 5.4, 5.16, 5.18)
  acceptRequest: (id: string) => Result<AppointmentActionResult>;
  rejectRequest: (id: string, reason?: string) => Result<AppointmentActionResult>;
  proposeNewTime: (id: string, startsAt: string) => Result<AppointmentActionResult>;
  cancelAppointment: (id: string, reason?: string) => Result<AppointmentActionResult>;
  deleteAppointment: (id: string) => Result<{ id: string }>;
  setStatus: (id: string, status: "arrived" | "completed" | "no_show") => Result<{ id: string; status: AppointmentStatus }>;
  completeWithPayment: (id: string, payment: { amount: number; method: Payment["method"] } | null) => Result<{ id: string }>;
  markPatientNotified: (id: string) => Result<{ id: string }>;
  createManualAppointment: (input: {
    patient: { id?: string; name: string; phone: string }; clinicId: string; serviceId: string; startsAt: string; source: "phone" | "walk_in"; note?: string;
  }) => Result<AppointmentActionResult>;
  openDays: (opts: { clinicId: string; serviceId: string; days?: number }) => Promise<{ date: string; open: boolean }[]>;
  slots: (opts: { clinicId: string; serviceId: string; date: string }) => Promise<Slot[]>;
  // closing hours (5.17) and search (5.22)
  affected: (opts: { clinicId?: string; startsAt: string; endsAt: string }) => Promise<AdminAppointment[]>;
  closeTime: (input: { clinicId?: string; startsAt: string; endsAt: string; reason: string; announce: boolean }) => Result<{ id: string }>;
  search: (q: string) => Promise<SearchHit[]>;
  // money (5.12, 5.13)
  addPayment: (input: { patientId: string; amount: number; method: Payment["method"]; note?: string; clinicId?: string }) => Result<Payment>;
  addExpense: (input: { clinicId: string; category: string; amount: number; note?: string; kind?: "expense" | "income" }) => Result<Expense>;
  updateExpense: (input: { id: string; category: string; amount: number; note?: string }) => Result<Expense>;
  deleteExpense: (id: string) => Result<{ id: string }>;
  // monthly bills (finance, second round)
  saveRecurringExpense: (input: { id?: string; clinicId: string; title: string; category: string; amount: number; dueDay: number }) => Result<RecurringExpense>;
  stopRecurringExpense: (id: string) => Result<{ id: string }>;
  payBill: (input: { id: string; amount?: number }) => Result<Bill>;
  unpayBill: (id: string) => Result<{ id: string }>;
  markDebtReminded: (patientId: string) => Result<{ id: string }>;
  // patient file (5.11)
  saveVisit: (input: {
    patientId: string; clinicId?: string; appointmentId?: string; diagnosis?: string; medicalNotes?: string; treatmentPlan?: string;
    procedures?: ProcedureInput[];
  }) => Result<Visit>;
  markProcedureDone: (id: string) => Result<{ id: string }>;
  updatePatient: (input: { id: string; name: string; phone: string; birthDate?: string | null; generalNotes?: string | null }) => Result<{ id: string }>;
  // notifications on this device (3.6)
  savePushDevice: (input: { endpoint: string; keys: { p256dh: string; auth: string }; userAgent?: string }) => Result<null>;
  sendTestPush: () => Result<{ sent: number }>;
  // my own account: email and password ("حسابي")
  changeMyEmail: (input: { email: string; back: "/admin/account" | "/account" }) => Result<{ email: string }>;
  changeMyPassword: (input: { password: string }) => Result<null>;
};

// ---------- the preview's stand-ins: nothing is stored ----------
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const mockActions: AdminActions = {
  acceptRequest: admin.acceptRequest,
  rejectRequest: admin.rejectRequest,
  proposeNewTime: admin.proposeNewTime,
  cancelAppointment: admin.cancelAppointment,
  deleteAppointment: admin.deleteAppointment,
  setStatus: admin.setStatus,
  completeWithPayment: tools.completeWithPayment,
  markPatientNotified: admin.markPatientNotified,
  createManualAppointment: tools.createManualAppointment,
  openDays: async (opts) => booking.getOpenDays(opts),
  slots: async (opts) => booking.getAvailableSlots(opts),
  affected: tools.getAffectedAppointments,
  closeTime: tools.closeTime,
  search: tools.searchAdmin,
  addPayment: admin.addPayment,
  addExpense: admin.addExpense,
  async updateExpense(input) {
    await wait(300);
    return { ok: true, data: { id: input.id, clinicId: "c1", clinicName: "عيادة دير أبو ضعيف", spentAt: new Date().toISOString(), category: input.category, amount: input.amount, note: input.note ?? null } };
  },
  async deleteExpense(id) {
    await wait(300);
    return { ok: true, data: { id } };
  },
  async saveRecurringExpense(input) {
    await wait(300);
    return { ok: true, data: { id: input.id ?? `r-${Date.now()}`, clinicId: input.clinicId, clinicName: "", title: input.title, category: input.category, amount: input.amount, dueDay: input.dueDay, active: true } };
  },
  async stopRecurringExpense(id) {
    await wait(300);
    return { ok: true, data: { id } };
  },
  async payBill(input) {
    await wait(300);
    return { ok: true, data: { id: input.id, clinicId: "", clinicName: "", title: "", category: "", amount: input.amount ?? 0, dueDate: "", state: "paid", expenseId: `e-${Date.now()}` } };
  },
  async unpayBill(id) {
    await wait(300);
    return { ok: true, data: { id } };
  },
  async markDebtReminded(patientId) {
    return { ok: true, data: { id: patientId } };
  },
  async saveVisit(input) {
    await wait(400);
    return {
      ok: true,
      data: {
        id: `v-new-${Date.now()}`,
        date: new Date().toISOString(),
        clinicName: "عيادة دير أبو ضعيف",
        doctorName: "الدكتورة نبال محاسنة",
        diagnosis: input.diagnosis?.trim() || null,
        medicalNotes: input.medicalNotes?.trim() || null,
        treatmentPlan: input.treatmentPlan?.trim() || null,
        procedures: (input.procedures ?? []).map((p, i) => ({
          id: `pr-new-${Date.now()}-${i}`,
          serviceName: p.description?.trim() || "إجراء",
          tooth: p.tooth?.trim() || null,
          description: p.description?.trim() || null,
          cost: p.cost ?? 0,
          status: p.done ? "done" : "planned",
        })),
      },
    };
  },
  async markProcedureDone(id) {
    await wait(300);
    return { ok: true, data: { id } };
  },
  async updatePatient(input) {
    await wait(300);
    return { ok: true, data: { id: input.id } };
  },
  async savePushDevice() {
    return { ok: true, data: null };
  },
  // the preview has no server keys: show the same notification locally instead
  async changeMyEmail(input) {
    await wait(400);
    return { ok: true, data: { email: input.email } };
  },
  async changeMyPassword() {
    await wait(400);
    return { ok: true, data: null };
  },
  async sendTestPush() {
    new Notification("الإشعارات شغّالة ✓", { body: "هيك رح يوصلك كل طلب موعد جديد.", dir: "rtl", lang: "ar" });
    return { ok: true, data: { sent: 1 } };
  },
};

const Ctx = createContext<AdminActions>(mockActions);

export function AdminActionsProvider({ actions, children }: { actions: AdminActions; children: ReactNode }) {
  return <Ctx.Provider value={actions}>{children}</Ctx.Provider>;
}

export function useAdminActions(): AdminActions {
  return useContext(Ctx);
}

// "One new request fewer": the request cards call it after accepting, rejecting or proposing, and AdminShell
// lowers the badge on "الطلبات" right away (no reload).
const Handled = createContext<() => void>(() => {});
export const RequestHandledProvider = Handled.Provider;
export function useRequestHandled(): () => void {
  return useContext(Handled);
}
