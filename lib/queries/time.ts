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

/** Minutes Hebron is ahead of UTC at a given moment (summer time aware). */
function hebronOffsetMinutes(at: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Hebron", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(at).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** "2026-10-10" at 9:30 in Hebron → ISO in UTC. */
export function hebronToIso(date: string, hour = 0, minute = 0): string {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, hour, minute);
  return new Date(guess - hebronOffsetMinutes(new Date(guess)) * 60000).toISOString();
}

/** One Hebron day as an ISO range [from, to), `offset` days from today. */
export function hebronDay(offset = 0): { from: string; to: string } {
  const day = addDays(hebronToday(), offset);
  return { from: hebronToIso(day), to: hebronToIso(addDays(day, 1)) };
}
