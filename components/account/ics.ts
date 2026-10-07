// Client-only helper: a tiny .ics file so the patient can add an appointment to the phone calendar.

/** A tiny .ics file so the patient can add a confirmed appointment to the phone calendar. */
export function downloadIcs(a: { number: number; startsAt: string; clinicName: string; serviceName: string }) {
  const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ends = new Date(new Date(a.startsAt).getTime() + 30 * 60000).toISOString();
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//nibal-clinic//ar", "BEGIN:VEVENT",
    `UID:appointment-${a.number}@nibal-clinic`, `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(a.startsAt)}`, `DTEND:${stamp(ends)}`,
    `SUMMARY:موعد أسنان – ${a.clinicName}`, `DESCRIPTION:${a.serviceName}`, `LOCATION:${a.clinicName}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `موعد-${a.number}.ics` });
  link.click();
  URL.revokeObjectURL(url);
}
