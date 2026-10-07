// MOCK until #25 / #80 (tasks 4.1, 3.8) — replace with getMyAppointments(), getProposal() from @/lib/queries
// and cancelMyAppointment(), respondToProposal(), signIn(), signUp(), requestPasswordReset() from @/lib/actions.
// One appointment of every state the patient can see, with dates around today.
import { addDays, hebronToIso, hebronToday } from "./booking";
import type { ActionResult, MyAppointment, Proposal } from "./types";

const day = (n: number, h: number, m = 0) => hebronToIso(addDays(hebronToday(), n), h, m);
const DOCTOR = "الدكتورة نبال محاسنة";

export function mockMyAppointments(): MyAppointment[] {
  return [
    {
      id: "a1", number: 1040, startsAt: day(8, 11, 30), clinicName: "عيادة المغيّر", serviceName: "تنظيف وعناية وقائية",
      doctorName: DOCTOR, status: "proposed", previousStartsAt: day(6, 10), proposalToken: "demo", canCancel: true,
    },
    {
      id: "a2", number: 1041, startsAt: day(3, 9, 30), clinicName: "عيادة دير أبو ضعيف", serviceName: "الفحص والاستشارة",
      doctorName: DOCTOR, status: "confirmed", previousStartsAt: null, proposalToken: null, canCancel: true,
    },
    {
      id: "a3", number: 1043, startsAt: day(9, 13), clinicName: "عيادة دير أبو ضعيف", serviceName: "حشوات وعناية باللثة",
      doctorName: DOCTOR, status: "requested", previousStartsAt: null, proposalToken: null, canCancel: true,
    },
    {
      id: "a4", number: 1012, startsAt: day(-40, 10), clinicName: "عيادة المغيّر", serviceName: "الفحص والاستشارة",
      doctorName: DOCTOR, status: "completed", previousStartsAt: null, proposalToken: null, canCancel: false,
    },
    {
      id: "a5", number: 1020, startsAt: day(-12, 14), clinicName: "عيادة دير أبو ضعيف", serviceName: "تبييض وتجميل الابتسامة",
      doctorName: DOCTOR, status: "cancelled", previousStartsAt: null, proposalToken: null, canCancel: false,
    },
  ];
}

export async function getMyAppointments(): Promise<MyAppointment[]> {
  return mockMyAppointments();
}

export async function cancelMyAppointment(id: string): Promise<ActionResult<{ id: string }>> {
  await new Promise((r) => setTimeout(r, 500));
  return { ok: true, data: { id } };
}

/** "demo" is an open proposal, "used" was already answered, anything else expired. */
export async function getProposal(token: string): Promise<Proposal | null> {
  if (!/^[\w-]{3,}$/.test(token)) return null;
  return {
    appointmentNumber: 1040,
    clinicName: "عيادة المغيّر",
    serviceName: "تنظيف وعناية وقائية",
    requestedStartsAt: day(6, 10),
    proposedStartsAt: day(8, 11, 30),
    expiresAt: day(1, 10),
    state: token === "demo" ? "open" : token === "used" ? "accepted" : "expired",
  };
}

export async function respondToProposal(input: { token: string; accept: boolean }): Promise<ActionResult<{ state: "accepted" | "declined" }>> {
  await new Promise((r) => setTimeout(r, 500));
  return { ok: true, data: { state: input.accept ? "accepted" : "declined" } };
}

const notReady = { ok: false as const, error: { code: "not_implemented" as const, message: "تسجيل الدخول غير متاح بعد، قريبًا. يمكنك طلب موعد بدون حساب." } };

export const signIn: (input: { login: string; password: string }) => Promise<ActionResult<null>> = async () => {
  await new Promise((r) => setTimeout(r, 400));
  return notReady;
};

export const signUp: (input: { name: string; phone: string; email: string; password: string }) => Promise<ActionResult<null>> = async () => {
  await new Promise((r) => setTimeout(r, 400));
  return notReady;
};

export const requestPasswordReset: (input: { login: string }) => Promise<ActionResult<null>> = async () => {
  await new Promise((r) => setTimeout(r, 400));
  return { ok: false, error: { code: "not_implemented", message: "استعادة كلمة السر غير متاحة بعد. تواصل معنا عبر واتساب وسنساعدك." } };
};
