import { ltrDate } from "@/lib/ltr-date";
// Display helpers for the dashboard (D-18: Asia/Hebron; amounts in shekels).

const TZ = "Asia/Hebron";
const LOCALE = "ar-PS-u-nu-latn";

/** 1250 → "1,250 ₪" (wrap in dir="ltr" when inline with Arabic). */
export function formatMoney(amount: number): string {
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(amount)} ₪`;
}

/** "الخميس، 8/10/2026" */
export function formatDay(iso: string): string {
  return ltrDate(new Intl.DateTimeFormat(LOCALE, { timeZone: TZ, weekday: "long", day: "numeric", month: "numeric", year: "numeric" }).format(new Date(iso)));
}

/** "8/10/2026" */
export function formatShortDate(iso: string): string {
  return ltrDate(new Intl.DateTimeFormat(LOCALE, { timeZone: TZ, day: "numeric", month: "numeric", year: "numeric" }).format(new Date(iso)));
}

/** "10:30 ص" */
export function formatClock(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

/** "YYYY-MM-DD" of an instant, in Hebron. */
export function hebronDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
}

/** Local "07XXXXXXXX" style for display: "+970591234567" → "0591 234 567". */
export function formatPhone(e164: string): string {
  const local = e164.replace(/^\+97[02]/, "0");
  return local.replace(/^(\d{4})(\d{3})(\d+)$/, "$1 $2 $3");
}
