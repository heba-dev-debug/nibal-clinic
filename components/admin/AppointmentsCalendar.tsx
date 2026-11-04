"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Phone, X } from "lucide-react";
import { Button } from "../Button";
import StatusBadge from "../account/StatusBadge";
import PatientMessageButton from "./PatientMessageButton";
import NotSentBadge from "./NotSentBadge";
import { formatClock, formatDay, formatPhone, hebronDate } from "./admin-format";
// MOCK until A's lib/actions/admin/appointments.ts
import { useAdminActions, useRequestHandled } from "./AdminActions";
import type { AdminAppointment, PatientMessage } from "@/lib/mocks/admin-types";
import type { AppointmentStatus } from "@/lib/mocks/types";
import { ltrDate } from "@/lib/ltr-date";

type View = "day" | "week" | "month";

// R-6 colors: confirmed / pending / cancelled / completed (brand/README.md)
const CHIP: Record<AppointmentStatus, string> = {
  confirmed: "border-s-status-confirmed bg-secondary",
  arrived: "border-s-status-confirmed bg-secondary",
  requested: "border-s-status-pending bg-accent/10",
  proposed: "border-s-status-pending bg-accent/10",
  completed: "border-s-status-completed bg-muted",
  no_show: "border-s-status-cancelled bg-destructive/5",
  rejected: "border-s-status-cancelled bg-destructive/5 line-through",
  cancelled: "border-s-status-cancelled bg-destructive/5 line-through",
};
const DOT: Partial<Record<AppointmentStatus, string>> = {
  confirmed: "bg-status-confirmed", arrived: "bg-status-confirmed", requested: "bg-status-pending", proposed: "bg-status-pending",
  completed: "bg-status-completed", cancelled: "bg-status-cancelled", no_show: "bg-status-cancelled", rejected: "bg-status-cancelled",
};
const LEGEND: [string, string][] = [
  ["bg-status-confirmed", "مؤكَّد"], ["bg-status-pending", "معلّق"], ["bg-status-completed", "مكتمل"], ["bg-status-cancelled", "ملغى"],
];
const WEEK_HEAD = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

function shift(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
const dow = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
/** Saturday that starts the week of `date` (the clinic week starts on Saturday). */
const weekStart = (date: string) => shift(date, -((dow(date) + 1) % 7));
const noon = (date: string) => `${date}T12:00:00Z`;
const monthLabel = (date: string) => ltrDate(new Intl.DateTimeFormat("ar-PS-u-nu-latn", { month: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(noon(date))));

// patientHref: "/admin/patients/{id}?clinic=…" — {id} is replaced (a string, because server components can't pass functions).
type CalendarProps = { appointments: AdminAppointment[]; today: string; patientHref: string; showClinic: boolean };

// Task 5.3: day / week / month with status colors; tap an appointment for details and status changes.
export default function AppointmentsCalendar({ appointments: initial, today, patientHref, showClinic }: CalendarProps) {
  const { cancelAppointment, deleteAppointment, setStatus } = useAdminActions();
  const requestHandled = useRequestHandled();
  const [appointments, setAppointments] = useState(initial);
  const [view, setView] = useState<View>("week");
  const [cursor, setCursor] = useState(today);
  const [selected, setSelected] = useState<AdminAppointment | null>(null);
  const [message, setMessage] = useState<PatientMessage | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  const byDate = useMemo(() => {
    const map = new Map<string, AdminAppointment[]>();
    for (const a of appointments) {
      const d = hebronDate(a.startsAt);
      map.set(d, [...(map.get(d) ?? []), a].sort((x, y) => x.startsAt.localeCompare(y.startsAt)));
    }
    return map;
  }, [appointments]);

  const step = view === "day" ? 1 : view === "week" ? 7 : 0;
  function move(dir: 1 | -1) {
    if (view === "month") {
      const [y, m] = cursor.split("-").map(Number);
      setCursor(new Date(Date.UTC(y, m - 1 + dir, 1)).toISOString().slice(0, 10));
    } else setCursor(shift(cursor, dir * step));
  }

  function update(a: AdminAppointment) {
    setAppointments((list) => list.map((x) => (x.id === a.id ? a : x)));
    setSelected(a);
  }

  async function changeStatus(status: "arrived" | "completed" | "no_show") {
    if (!selected) return;
    setPending(status);
    setError("");
    const result = await setStatus(selected.id, status);
    setPending(null);
    if (result.ok) update({ ...selected, status });
    else setError(result.error.message);
  }

  // D-34: cancel keeps the appointment in the patient's history and messages the reason; delete is for mistakes.
  const [removing, setRemoving] = useState<null | "cancel" | "delete">(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  async function cancel() {
    if (!selected) return;
    setPending("cancel");
    setError("");
    const result = await cancelAppointment(selected.id, reason);
    setPending(null);
    if (result.ok) {
      if (selected.status === "requested") requestHandled();
      update(result.data.appointment);
      setMessage(result.data.patientMessage);
      setRemoving(null);
      setReason("");
    } else setError(result.error.message);
  }

  async function remove() {
    if (!selected) return;
    setPending("delete");
    setError("");
    const result = await deleteAppointment(selected.id);
    setPending(null);
    if (result.ok) {
      if (selected.status === "requested") requestHandled();
      setAppointments((list) => list.filter((x) => x.id !== selected.id));
      setSelected(null);
      setRemoving(null);
    } else setError(result.error.message);
  }

  const title =
    view === "day" ? formatDay(noon(cursor)) : view === "week" ? `${formatDay(noon(weekStart(cursor)))} – ${formatDay(noon(shift(weekStart(cursor), 5)))}` : monthLabel(cursor);

  const chip = (a: AdminAppointment) => (
    <button
      key={a.id}
      type="button"
      onClick={() => {
        setSelected(a);
        setMessage(null);
        setRemoving(null);
        setReason("");
        setError("");
      }}
      className={`block w-full rounded-md border-s-[3px] px-2 py-1.5 text-start text-xs transition-colors hover:brightness-95 ${CHIP[a.status]}`}
    >
      <span className="font-medium">{formatClock(a.startsAt)}</span> · {a.patient.name}
      {showClinic && <span className="block truncate text-[10px] text-muted-foreground">{a.clinicName.replace("عيادة ", "")}</span>}
    </button>
  );

  return (
    <div>
      {/* toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => move(-1)} aria-label="السابق" className="grid size-9 place-items-center rounded-full border border-border hover:bg-muted">
            <ChevronRight className="size-4" aria-hidden />
          </button>
          <button type="button" onClick={() => setCursor(today)} className="h-9 rounded-full border border-border px-3 text-xs hover:bg-muted">
            اليوم
          </button>
          <button type="button" onClick={() => move(1)} aria-label="التالي" className="grid size-9 place-items-center rounded-full border border-border hover:bg-muted">
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <h2 className="ms-2 font-sans text-sm font-medium">{title}</h2>
        </div>
        <div role="radiogroup" aria-label="العرض" className="inline-flex rounded-full border border-border bg-card p-1 text-xs">
          {(["day", "week", "month"] as View[]).map((v) => (
            <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)} className="rounded-full px-3 py-1.5 aria-checked:bg-primary aria-checked:text-primary-foreground">
              {v === "day" ? "يوم" : v === "week" ? "أسبوع" : "شهر"}
            </button>
          ))}
        </div>
      </div>

      <ul className="mb-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {LEGEND.map(([cls, label]) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${cls}`} aria-hidden />
            {label}
          </li>
        ))}
      </ul>

      {view === "day" && (
        <div className="rounded-card border border-border/70 bg-card p-3">
          {(byDate.get(cursor) ?? []).length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">لا توجد مواعيد في هذا اليوم.</p>
          ) : (
            <div className="flex flex-col gap-2">{(byDate.get(cursor) ?? []).map(chip)}</div>
          )}
        </div>
      )}

      {view === "week" && (
        <div className="grid gap-2 md:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => shift(weekStart(cursor), i)).map((d) => (
            <div key={d} className={`rounded-card border bg-card p-2 ${d === today ? "border-primary/50" : "border-border/70"}`}>
              <button type="button" onClick={() => { setCursor(d); setView("day"); }} className="mb-2 block w-full px-1 text-start text-xs font-medium hover:text-primary">
                {formatDay(noon(d))}
              </button>
              <div className="flex flex-col gap-1.5">
                {(byDate.get(d) ?? []).map(chip)}
                {!(byDate.get(d) ?? []).length && <p className="px-1 text-[11px] text-muted-foreground/70">—</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {view === "month" && (
        <div className="rounded-card border border-border/70 bg-card p-2">
          <div className="grid grid-cols-7 text-center text-[11px] text-muted-foreground">
            {WEEK_HEAD.map((d) => (
              <div key={d} className="py-1.5">{d.replace("ال", "")}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {(() => {
              const first = `${cursor.slice(0, 7)}-01`;
              const start = weekStart(first);
              return Array.from({ length: 42 }, (_, i) => shift(start, i)).map((d) => {
                const list = byDate.get(d) ?? [];
                const inMonth = d.slice(0, 7) === cursor.slice(0, 7);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => { setCursor(d); setView("day"); }}
                    className={`min-h-16 rounded-md p-1.5 text-start text-xs hover:bg-muted ${inMonth ? "" : "opacity-35"} ${d === today ? "ring-1 ring-primary" : ""}`}
                  >
                    <span className="block">{Number(d.slice(8))}</span>
                    <span className="mt-1 flex flex-wrap gap-0.5">
                      {list.slice(0, 8).map((a) => (
                        <span key={a.id} className={`size-1.5 rounded-full ${DOT[a.status]}`} aria-hidden />
                      ))}
                    </span>
                    {list.length > 0 && <span className="sr-only">{list.length} مواعيد</span>}
                  </button>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* details panel */}
      {selected && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-primary-deep/30 sm:items-center" onClick={() => setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-label="تفاصيل الموعد" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-card bg-card p-6 shadow-xl sm:rounded-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link href={patientHref.replace("{id}", selected.patient.id)} className="font-display text-2xl hover:text-primary hover:underline">
                  {selected.patient.name}
                </Link>
                <a href={`tel:${selected.patient.phone}`} className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Phone className="size-3.5" strokeWidth={1.5} aria-hidden />
                  <span dir="ltr">{formatPhone(selected.patient.phone)}</span>
                </a>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="إغلاق" className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <p className="mt-4 text-sm">{formatDay(selected.startsAt)}، {formatClock(selected.startsAt)}</p>
            <p className="text-sm text-muted-foreground">{selected.serviceName} · {selected.clinicName}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <StatusBadge status={selected.status} />
              {!selected.patientNotified && !message && <NotSentBadge />}
            </div>
            {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

            {["confirmed", "arrived"].includes(selected.status) && (
              <div className="mt-5 flex flex-wrap gap-2">
                {selected.status === "confirmed" && (
                  <Button size="md" pending={pending === "arrived"} disabled={!!pending} onClick={() => changeStatus("arrived")}>وصل</Button>
                )}
                <Button size="md" variant="outline" pending={pending === "completed"} disabled={!!pending} onClick={() => changeStatus("completed")}>مكتمل</Button>
                {selected.status === "confirmed" && (
                  <Button size="md" variant="outline" pending={pending === "no_show"} disabled={!!pending} onClick={() => changeStatus("no_show")}>لم يحضر</Button>
                )}
              </div>
            )}

            {!message && (
              <div className="mt-5 border-t border-border pt-4 text-sm">
                {removing === "cancel" ? (
                  <div>
                    <label htmlFor="cancel-reason" className="mb-2 block">
                      سبب الإلغاء <span className="text-muted-foreground">(اختياري، بيوصل للمريض)</span>
                    </label>
                    <input id="cancel-reason" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلًا: ظرف طارئ" className="h-11 w-full rounded-field border border-border bg-background px-3 focus:border-primary focus:outline-none" />
                    <div className="mt-3 flex gap-2">
                      <Button size="md" pending={pending === "cancel"} disabled={!!pending} onClick={cancel} className="bg-destructive hover:bg-destructive/90">تأكيد الإلغاء</Button>
                      <Button size="md" variant="outline" onClick={() => setRemoving(null)}>تراجع</Button>
                    </div>
                  </div>
                ) : removing === "delete" ? (
                  <div>
                    <p>حذف نهائي، كأنه ما انحجز. بدون رسالة للمريض. للمواعيد اللي انضافت بالغلط بس.</p>
                    <div className="mt-3 flex gap-2">
                      <Button size="md" pending={pending === "delete"} disabled={!!pending} onClick={remove} className="bg-destructive hover:bg-destructive/90">احذف نهائيًا</Button>
                      <Button size="md" variant="outline" onClick={() => setRemoving(null)}>تراجع</Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {["requested", "proposed", "confirmed", "arrived"].includes(selected.status) && (
                      <button type="button" onClick={() => setRemoving("cancel")} className="text-destructive hover:underline">إلغاء الموعد</button>
                    )}
                    <button type="button" onClick={() => setRemoving("delete")} className="text-xs text-muted-foreground hover:text-destructive">حذف (انضاف بالغلط)</button>
                  </div>
                )}
              </div>
            )}
            {message && <div className="mt-5"><PatientMessageButton appointmentId={selected.id} message={message} onSent={() => update({ ...selected, patientNotified: true })} /></div>}
          </div>
        </div>
      )}
    </div>
  );
}
