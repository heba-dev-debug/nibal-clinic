// The ready WhatsApp texts the dashboard opens for the doctor to send (D-26). Arabic, short, first name only.
// Every message about an appointment ends with its private link (D-33), when there is one.
import { SITE_URL } from "@/components/site-links";
import type { AdminAppointment, PatientSummary } from "@/lib/queries/types";
import { ltrDate } from "@/lib/ltr-date";
import { BRAND } from "@/lib/brand";

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  ltrDate(new Intl.DateTimeFormat("ar-PS-u-nu-latn", { timeZone: "Asia/Hebron", ...o }).format(new Date(iso)));

/** "السبت، 10/10/2026 الساعة 9:30 ص" */
export const when = (iso: string) =>
  `${fmt(iso, { weekday: "long", day: "numeric", month: "numeric", year: "numeric" })} الساعة ${fmt(iso, { hour: "numeric", minute: "2-digit" })}`;

const first = (name: string) => name.trim().split(" ")[0];

export function appointmentLink(token: string | null): string {
  return token ? `\nتفاصيل موعدك: ${SITE_URL}/a/${token}` : "";
}

export type MessageKind = "accept" | "reject" | "propose" | "cancel" | "manual";

export function appointmentMessage(a: AdminAppointment, kind: MessageKind, opts: { reason?: string; token?: string | null } = {}): string {
  const name = first(a.patient.name);
  const reason = opts.reason?.trim();
  const link = appointmentLink(opts.token ?? null);
  switch (kind) {
    case "accept":
      return `مرحبًا ${name}، تمّ تأكيد موعدك في ${a.clinicName} يوم ${when(a.startsAt)}. نراك قريبًا.${link}`;
    case "reject":
      return `مرحبًا ${name}، نعتذر، لم نتمكّن من تأكيد موعدك يوم ${when(a.startsAt)}${reason ? ` (${reason})` : ""}. يسعدنا اختيار وقت آخر من الموقع.`;
    case "propose":
      return `مرحبًا ${name}، نقترح موعدًا بديلًا في ${a.clinicName} يوم ${when(a.startsAt)}. للموافقة أو طلب وقت آخر افتح الرابط.${link}`;
    case "cancel":
      return `مرحبًا ${name}، نعتذر، تمّ إلغاء موعدك يوم ${when(a.startsAt)}${reason ? ` (${reason})` : ""}. يسعدنا اختيار وقت آخر، أو ردّ على هذه الرسالة.${link}`;
    case "manual":
      return `مرحبًا ${name}، تمّ تسجيل موعدك في ${a.clinicName} ${when(a.startsAt)}. نراك قريبًا.${link}`;
  }
}

export function reminderText(a: AdminAppointment, token: string | null = null): string {
  return `مرحبًا ${first(a.patient.name)}، نذكّرك بموعدك غدًا في ${a.clinicName}، ${when(a.startsAt)}. إذا تغيّر شيء، ردّ على هذه الرسالة.${appointmentLink(token)}`;
}

export function closureMessage(a: AdminAppointment, reason: string, token: string | null = null): string {
  return `مرحبًا ${first(a.patient.name)}، نعتذر، العيادة مغلقة ${when(a.startsAt)}${reason ? ` (${reason})` : ""}، لذلك أُلغي موعدك. يسعدنا اختيار وقت آخر من الموقع أو بالرد على هذه الرسالة.${appointmentLink(token)}`;
}

export function debtText(p: PatientSummary): string {
  return `مرحبًا ${first(p.name)}، نتمنّى أن تكون بخير. نودّ تذكيرك بلطف بمبلغ ${p.balance} شيكل متبقٍ من علاجك في ${BRAND.clinic}. يمكنك تسديده في زيارتك القادمة. شكرًا لك.`;
}
