"use client";

import { useState } from "react";
import { CalendarPlus, MapPin } from "lucide-react";
import StatusBadge from "./StatusBadge";
import ProposalResponse from "./ProposalResponse";
import { formatDate, formatTime } from "../format";
import { cancelMyAppointment } from "@/lib/mocks/account"; // MOCK until #25: then "@/lib/actions"
import type { MyAppointment } from "@/lib/mocks/types";

/** A tiny .ics file so the patient can add a confirmed appointment to the phone calendar. */
function downloadIcs(a: MyAppointment) {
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

// Task 4.3: one appointment in "مواعيدي". Cancelling takes two taps on the page (no confirm() popup).
export default function AppointmentCard({ appointment }: { appointment: MyAppointment }) {
  const [status, setStatus] = useState(appointment.status);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const a = { ...appointment, status };
  const upcoming = ["requested", "proposed", "confirmed"].includes(status);

  async function cancel() {
    setPending(true);
    const result = await cancelMyAppointment(a.id);
    setPending(false);
    if (result.ok) setStatus("cancelled");
    else setError(result.error.message);
    setConfirming(false);
  }

  return (
    <article className={`rounded-card border bg-card p-6 ${status === "proposed" ? "border-accent/60" : "border-border/70"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={status} />
        <span className="text-xs text-muted-foreground" dir="ltr">#{a.number}</span>
      </div>
      <h3 className="mt-3 text-xl">{a.serviceName}</h3>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
        <MapPin className="size-4" strokeWidth={1.5} aria-hidden />
        {a.clinicName}
      </p>

      {status === "proposed" && a.proposalToken && a.previousStartsAt ? (
        <div className="mt-5 border-t border-border pt-5">
          <ProposalResponse
            token={a.proposalToken}
            clinicName={a.clinicName}
            requestedStartsAt={a.previousStartsAt}
            proposedStartsAt={a.startsAt}
          />
        </div>
      ) : (
        <p className="mt-3 text-[15px]">
          {formatDate(a.startsAt)}، {formatTime(a.startsAt)}
        </p>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

      {upcoming && (
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border pt-4 text-sm">
          {status === "confirmed" && (
            <button type="button" onClick={() => downloadIcs(a)} className="inline-flex items-center gap-2 text-primary hover:underline">
              <CalendarPlus className="size-4" strokeWidth={1.5} aria-hidden />
              أضف إلى التقويم
            </button>
          )}
          {a.canCancel &&
            (confirming ? (
              <span className="flex flex-wrap items-center gap-3">
                <span>متأكد من إلغاء الموعد؟</span>
                <button type="button" onClick={cancel} disabled={pending} className="font-medium text-destructive hover:underline">
                  {pending ? "جاري…" : "نعم، ألغِ الموعد"}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="text-muted-foreground hover:underline">
                  تراجع
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="text-muted-foreground hover:text-destructive">
                إلغاء الموعد
              </button>
            ))}
        </div>
      )}
    </article>
  );
}
