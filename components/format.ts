import { ltrDate } from "@/lib/ltr-date";
// Display helpers shared by components (D-18: everything in Asia/Hebron).

const DAY_NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

/** [6, 1, 3] → "السبت، الاثنين، الأربعاء" (the week starts on Saturday here). */
export function formatDays(days: number[]): string {
  return [...days]
    .sort((a, b) => ((a + 1) % 7) - ((b + 1) % 7))
    .map((d) => DAY_NAMES[d])
    .join("، ");
}

const TZ = "Asia/Hebron";

/** "الثلاثاء، 14/10/2026" (D-18; the month as a number, not everyone knows its name). */
export function formatDate(iso: string): string {
  return ltrDate(new Intl.DateTimeFormat("ar-PS-u-nu-latn", { timeZone: TZ, weekday: "long", day: "numeric", month: "numeric", year: "numeric" }).format(new Date(iso)));
}

/** "4:30 م" (D-18). */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("ar-PS-u-nu-latn", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

/** Hour 0-23 in Hebron, to split times into "صباحًا" and "مساءً". */
export function hebronHour(iso: string): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(new Date(iso)));
}
