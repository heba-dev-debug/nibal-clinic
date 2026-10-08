"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../Button";
import { formatDays } from "../format";
import type { Clinic, TimeOffItem } from "@/lib/queries/types";
import type { ActionResult } from "@/lib/actions/types";

const DAYS = [6, 0, 1, 2, 3, 4, 5]; // Saturday first
const DAY_NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

type TimeOff = { id: string; clinicId: string; from: string; to: string; reason: string };

export type ClinicsActions = {
  saveClinic: (c: Clinic) => Promise<ActionResult<{ id: string }>>;
  addTimeOff: (input: { clinicId: string | null; from: string; to?: string; reason?: string }) => Promise<ActionResult<TimeOffItem>>;
  deleteTimeOff: (id: string) => Promise<ActionResult<{ id: string }>>;
};

const hebronDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hebron" }).format(new Date(iso));

/** A closed time from the database as whole days: the last day is the one before it ends. */
function toRow(t: TimeOffItem): TimeOff {
  return { id: t.id, clinicId: t.clinicId ?? "all", from: hebronDate(t.startsAt), to: hebronDate(new Date(Date.parse(t.endsAt) - 1).toISOString()), reason: t.reason ?? "" };
}

// Task 5.7 (R-1): each clinic's details, working days and hours, and days off.
// With `actions` it saves through lib/actions/admin/settings.ts; without (the /dev preview) it only changes the page.
export default function ClinicsEditor({ clinics: initial, timeOff: initialOff = [], actions }: { clinics: Clinic[]; timeOff?: TimeOffItem[]; actions?: ClinicsActions }) {
  const [clinics, setClinics] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [timeOff, setTimeOff] = useState<TimeOff[]>(initialOff.map(toRow));
  const [off, setOff] = useState({ clinicId: "all", from: "", to: "", reason: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Runs an action with the busy state and the error line; true when it worked (always, without actions).
  async function run<T>(call: (() => Promise<ActionResult<T>>) | undefined): Promise<T | true | null> {
    if (!call) return true;
    setBusy(true);
    setError("");
    const result = await call();
    setBusy(false);
    if (!result.ok) {
      setError(result.error.message);
      return null;
    }
    return result.data;
  }

  async function saveClinic(next: Clinic) {
    if (!(await run(actions && (() => actions.saveClinic(next))))) return;
    setClinics((prev) => prev.map((x) => (x.id === next.id ? next : x)));
    setEditing(null);
  }

  async function addOff() {
    if (!off.from) return;
    const to = off.to || off.from;
    const added = await run(actions && (() => actions.addTimeOff({ clinicId: off.clinicId === "all" ? null : off.clinicId, from: off.from, to, reason: off.reason })));
    if (!added) return;
    setTimeOff((prev) => [...prev, { ...off, to, id: added === true ? `${Date.now()}` : added.id }]);
    setOff({ ...off, from: "", to: "", reason: "" });
  }

  async function removeOff(id: string) {
    if (!(await run(actions && (() => actions.deleteTimeOff(id))))) return;
    setTimeOff((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <div className="flex flex-col gap-8">
      {error && <p role="alert" className="rounded-field bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
      <ul className="grid gap-4 lg:grid-cols-2">
        {clinics.map((c) =>
          editing === c.id ? (
            <ClinicForm key={c.id} clinic={c} busy={busy} onSave={saveClinic} onCancel={() => setEditing(null)} />
          ) : (
            <li key={c.id} className="rounded-card border border-border/70 bg-card p-5 text-sm">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl">{c.name}</h3>
                <Button variant="outline" onClick={() => setEditing(c.id)} className="h-9 px-4">تعديل</Button>
              </div>
              <p className="mt-2 text-muted-foreground">{c.area}{c.address ? ` · ${c.address}` : ""}</p>
              <p className="mt-2">{formatDays(c.days)}</p>
              <p className="text-muted-foreground" dir="ltr"><span className="block text-start">{c.opensAt} – {c.closesAt}</span></p>
              {!c.address && <p className="mt-3 text-xs text-accent">العنوان ورابط الخريطة لسا فاضيين.</p>}
            </li>
          ),
        )}
      </ul>

      <section>
        <h3 className="mb-1 text-xl">الإجازات والعطل</h3>
        <p className="mb-4 text-sm text-muted-foreground">بهالأيام ما بتطلع أوقات للحجز.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addOff();
          }}
          className="grid gap-3 rounded-card border border-border/70 bg-card p-5 sm:grid-cols-5"
        >
          <label className="text-xs">
            العيادة
            <select value={off.clinicId} onChange={(e) => setOff({ ...off, clinicId: e.target.value })} className={`${field} mt-1`}>
              <option value="all">العيادتين</option>
              {clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="text-xs">
            من
            <input type="date" required value={off.from} onChange={(e) => setOff({ ...off, from: e.target.value })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs">
            إلى
            <input type="date" value={off.to} min={off.from} onChange={(e) => setOff({ ...off, to: e.target.value })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs">
            السبب (اختياري)
            <input value={off.reason} onChange={(e) => setOff({ ...off, reason: e.target.value })} placeholder="عيد الأضحى" className={`${field} mt-1`} />
          </label>
          <Button type="submit" variant="outline" disabled={busy} className="self-end">
            <Plus className="size-4" aria-hidden />
            إضافة
          </Button>
        </form>
        {timeOff.length > 0 && (
          <ul className="mt-3 divide-y divide-border rounded-card border border-border/70 bg-card text-sm">
            {timeOff.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span>
                  <span dir="ltr">{t.from}{t.to !== t.from ? ` → ${t.to}` : ""}</span>
                  <span className="text-muted-foreground"> · {t.clinicId === "all" ? "العيادتين" : clinics.find((c) => c.id === t.clinicId)?.name}{t.reason && ` · ${t.reason}`}</span>
                </span>
                <button type="button" aria-label="حذف" disabled={busy} onClick={() => removeOff(t.id)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="size-4" strokeWidth={1.5} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ClinicForm({ clinic, busy, onSave, onCancel }: { clinic: Clinic; busy: boolean; onSave: (c: Clinic) => void; onCancel: () => void }) {
  const [c, setC] = useState(clinic);
  return (
    <li className="rounded-card border border-primary/30 bg-card p-5">
      <form onSubmit={(e) => { e.preventDefault(); onSave(c); }} className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs sm:col-span-2">الاسم<input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} className={`${field} mt-1`} /></label>
        <label className="text-xs sm:col-span-2">العنوان<input value={c.address ?? ""} onChange={(e) => setC({ ...c, address: e.target.value || null })} className={`${field} mt-1`} /></label>
        <label className="text-xs">رابط الخريطة<input value={c.mapUrl ?? ""} onChange={(e) => setC({ ...c, mapUrl: e.target.value || null })} dir="ltr" placeholder="https://maps.google.com/…" className={`${field} mt-1`} /></label>
        <label className="text-xs">هاتف العيادة<input value={c.phone ?? ""} onChange={(e) => setC({ ...c, phone: e.target.value || null })} dir="ltr" placeholder="+970…" className={`${field} mt-1`} /></label>
        <fieldset className="text-xs sm:col-span-2">
          <legend>أيام الدوام</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {DAYS.map((d) => (
              <button key={d} type="button" aria-pressed={c.days.includes(d)} onClick={() => setC({ ...c, days: c.days.includes(d) ? c.days.filter((x) => x !== d) : [...c.days, d] })} className="rounded-full border border-border px-3 py-1.5 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                {DAY_NAMES[d]}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="text-xs">من الساعة<input type="time" value={c.opensAt} onChange={(e) => setC({ ...c, opensAt: e.target.value })} className={`${field} mt-1`} /></label>
        <label className="text-xs">لحد الساعة<input type="time" value={c.closesAt} onChange={(e) => setC({ ...c, closesAt: e.target.value })} className={`${field} mt-1`} /></label>
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" arrow disabled={busy}>{busy ? "عم بنحفظ…" : "حفظ"}</Button>
          <Button type="button" variant="outline" onClick={onCancel}>تراجع</Button>
        </div>
      </form>
    </li>
  );
}
