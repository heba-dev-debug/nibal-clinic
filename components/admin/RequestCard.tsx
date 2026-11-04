"use client";

import { useEffect, useState } from "react";
import { holdRefresh } from "./LiveRefresh";
import Link from "next/link";
import { CalendarClock, MapPin, MessageSquareText, Phone } from "lucide-react";
import { Button } from "../Button";
import StatusBadge from "../account/StatusBadge";
import PatientMessageButton from "./PatientMessageButton";
import NotSentBadge from "./NotSentBadge";
import { formatClock, formatDay, formatPhone } from "./admin-format";
import { useAdminActions, useRequestHandled } from "./AdminActions";
import { useLoaded } from "./use-loaded";
import type { PatientMessage } from "@/lib/actions/types";
import type { AdminAppointment } from "@/lib/queries/types";

type Mode = "idle" | "propose" | "reject";

// Task 5.3 (R-2): one booking request. Accept in one tap; propose another time or reject with a reason.
// Every outcome ends with the ready WhatsApp message for the patient (D-26).
export default function RequestCard({ request, patientHref }: { request: AdminAppointment; patientHref: string }) {
  const { acceptRequest, proposeNewTime, rejectRequest, openDays, slots: freeTimes } = useAdminActions();
  const requestHandled = useRequestHandled();
  const [a, setA] = useState(request);
  const [mode, setMode] = useState<Mode>("idle");
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<PatientMessage | null>(null);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");

  // while the WhatsApp message waits to be sent, the live refresh waits too (it would take the button away)
  const unsent = !!message && !a.patientNotified;
  useEffect(() => (unsent ? holdRefresh() : undefined), [unsent]);

  const { clinicId, serviceId } = a;
  const days = (useLoaded(mode === "propose" ? `${clinicId}|${serviceId}` : "", () => openDays({ clinicId, serviceId, days: 14 })) ?? [])
    .filter((d) => d.open).slice(0, 8);
  const slots = useLoaded(day ? `${clinicId}|${serviceId}|${day}` : "", () => freeTimes({ clinicId, serviceId, date: day })) ?? [];

  async function run(kind: string, action: () => ReturnType<typeof acceptRequest>) {
    setPending(kind);
    setError("");
    const result = await action();
    setPending(null);
    if (result.ok) {
      if (a.status === "requested") requestHandled();
      setA(result.data.appointment);
      setMessage(result.data.patientMessage);
      setMode("idle");
    } else setError(result.error.message);
  }

  const open = a.status === "requested";

  return (
    <article className={`rounded-card border bg-card p-5 sm:p-6 ${open ? "border-accent/50" : "border-border/70"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={patientHref} className="font-display text-xl hover:text-primary hover:underline">
            {a.patient.name}
          </Link>
          <a href={`tel:${a.patient.phone}`} className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary">
            <Phone className="size-3.5" strokeWidth={1.5} aria-hidden />
            <span dir="ltr">{formatPhone(a.patient.phone)}</span>
          </a>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge status={a.status} />
          {!a.patientNotified && !message && <NotSentBadge />}
          <span className="text-[11px] text-muted-foreground" dir="ltr">#{a.number}{a.source === "phone" ? " · هاتف" : ""}</span>
        </div>
      </div>

      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2">
          <dt><CalendarClock className="size-4 text-primary" strokeWidth={1.5} aria-label="الموعد" /></dt>
          <dd>{formatDay(a.startsAt)}، {formatClock(a.startsAt)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt><MapPin className="size-4 text-primary" strokeWidth={1.5} aria-label="العيادة" /></dt>
          <dd>{a.clinicName} · {a.serviceName}</dd>
        </div>
        {a.patientNote && (
          <div className="flex items-start gap-2 sm:col-span-2">
            <dt><MessageSquareText className="mt-0.5 size-4 text-primary" strokeWidth={1.5} aria-label="ملاحظة المريض" /></dt>
            <dd className="text-muted-foreground">{a.patientNote}</dd>
          </div>
        )}
      </dl>

      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

      {open && mode === "idle" && (
        <div className="mt-5 flex flex-wrap gap-2">
          <Button arrow pending={pending === "accept"} disabled={!!pending} onClick={() => run("accept", () => acceptRequest(a.id))}>
            قبول
          </Button>
          <Button variant="outline" disabled={!!pending} onClick={() => setMode("propose")}>
            اقتراح وقت آخر
          </Button>
          <Button variant="outline" disabled={!!pending} onClick={() => setMode("reject")} className="text-destructive">
            رفض
          </Button>
        </div>
      )}

      {open && mode === "propose" && (
        <div className="mt-5 border-t border-border pt-5">
          <p className="mb-3 text-sm font-medium">اختاري يومًا ووقتًا في {a.clinicName}</p>
          <div className="flex flex-wrap gap-2">
            {days.map((d) => (
              <button
                key={d.date}
                type="button"
                aria-pressed={day === d.date}
                onClick={() => {
                  setDay(d.date);
                  setSlot("");
                }}
                className="rounded-full border border-border px-3 py-1.5 text-xs aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {formatDay(`${d.date}T12:00:00Z`)}
              </button>
            ))}
          </div>
          {day && (
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {slots.map((s) => (
                <button
                  key={s.startsAt}
                  type="button"
                  aria-pressed={slot === s.startsAt}
                  onClick={() => setSlot(s.startsAt)}
                  className="h-10 rounded-field border border-border text-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {formatClock(s.startsAt)}
                </button>
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button arrow disabled={!slot || !!pending} pending={pending === "propose"} onClick={() => run("propose", () => proposeNewTime(a.id, slot))}>
              أرسل الاقتراح
            </Button>
            <Button variant="outline" onClick={() => setMode("idle")}>
              تراجع
            </Button>
          </div>
        </div>
      )}

      {open && mode === "reject" && (
        <div className="mt-5 border-t border-border pt-5">
          <label htmlFor={`reason-${a.id}`} className="mb-2 block text-sm">
            السبب <span className="text-muted-foreground">(اختياري، بيوصل للمريض)</span>
          </label>
          <input
            id={`reason-${a.id}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="مثلًا: العيادة مغلقة هذا اليوم لظرف طارئ."
            className="h-11 w-full rounded-field border border-border bg-background px-4 text-sm focus:border-primary focus:outline-none"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button pending={pending === "reject"} disabled={!!pending} onClick={() => run("reject", () => rejectRequest(a.id, reason.trim() || undefined))} className="bg-destructive hover:bg-destructive/90">
              تأكيد الرفض
            </Button>
            <Button variant="outline" onClick={() => setMode("idle")}>
              تراجع
            </Button>
          </div>
        </div>
      )}

      {message && (
        <div className="mt-5">
          <PatientMessageButton appointmentId={a.id} message={message} onSent={() => setA({ ...a, patientNotified: true })} />
        </div>
      )}

      {!message && a.status === "proposed" && (
        <p className="mt-4 text-xs text-muted-foreground">بانتظار رد المريض على الوقت المقترح.</p>
      )}
    </article>
  );
}
