"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../Button";
import { formatDays } from "../format";
import type { Clinic } from "@/lib/mocks/types"; // MOCK until #80

const DAYS = [6, 0, 1, 2, 3, 4, 5]; // Saturday first
const DAY_NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

type TimeOff = { id: string; clinicId: string; from: string; to: string; reason: string };

// Task 5.7 (R-1): each clinic's details, working days and hours, and days off. Saving is A's (MOCK: local state).
export default function ClinicsEditor({ clinics: initial }: { clinics: Clinic[] }) {
  const [clinics, setClinics] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [timeOff, setTimeOff] = useState<TimeOff[]>([]);
  const [off, setOff] = useState({ clinicId: "all", from: "", to: "", reason: "" });

  return (
    <div className="flex flex-col gap-8">
      <ul className="grid gap-4 lg:grid-cols-2">
        {clinics.map((c) =>
          editing === c.id ? (
            <ClinicForm key={c.id} clinic={c} onSave={(next) => { setClinics(clinics.map((x) => (x.id === next.id ? next : x))); setEditing(null); }} onCancel={() => setEditing(null)} />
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
            if (!off.from) return;
            setTimeOff([...timeOff, { ...off, id: `${Date.now()}`, to: off.to || off.from }]);
            setOff({ ...off, from: "", to: "", reason: "" });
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
          <Button type="submit" variant="outline" className="self-end">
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
                <button type="button" aria-label="حذف" onClick={() => setTimeOff(timeOff.filter((x) => x.id !== t.id))} className="text-muted-foreground hover:text-destructive">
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

function ClinicForm({ clinic, onSave, onCancel }: { clinic: Clinic; onSave: (c: Clinic) => void; onCancel: () => void }) {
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
          <Button type="submit" arrow>حفظ</Button>
          <Button type="button" variant="outline" onClick={onCancel}>تراجع</Button>
        </div>
      </form>
    </li>
  );
}
