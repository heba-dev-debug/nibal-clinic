// Dates and times as the clinic sees them: Asia/Hebron (D-18), whatever the server's own time zone is.

/** Today's date in Hebron, "YYYY-MM-DD". */
export function hebronToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hebron" }).format(new Date());
}

/** "YYYY-MM-DD" plus n days. */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "09:00:00" → "09:00". */
export function hhmm(time: string): string {
  return time.slice(0, 5);
}

/** "16:00:00" → "4:00 م" (how the site writes hours). */
export function arabicTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${h < 12 ? "ص" : "م"}`;
}
