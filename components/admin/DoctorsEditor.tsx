"use client";

import { useState } from "react";
import { CalendarPlus, Trash2, UserPlus } from "lucide-react";
import { Button } from "../Button";
import { formatDay } from "./admin-format";
import type { Clinic, VisitingDay } from "@/lib/mocks/types"; // MOCK until #90

type Session = VisitingDay & { doctorId: string };
type Doctor = { id: string; name: string; title: string; serviceNames: string[] };
const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

function addDays(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// Task 5.15 (R-9, D-28): visiting doctors (the orthodontist) and the dates they come.
// Picking a date makes their services bookable that day at that clinic; "كرّري" adds the same weekday for a few weeks.
export default function DoctorsEditor({ doctors: initialDoctors, sessions: initial, clinics, today }: { doctors: Doctor[]; sessions: Session[]; clinics: Clinic[]; today: string }) {
  const [doctors, setDoctors] = useState(initialDoctors);
  const [sessions, setSessions] = useState(initial);
  const [form, setForm] = useState({ doctorId: initialDoctors[0]?.id ?? "", clinicId: clinics[0]?.id ?? "", date: "", starts: "10:00", ends: "15:00", repeat: 1 });
  const [newDoctor, setNewDoctor] = useState({ name: "", title: "" });
  const [addingDoctor, setAddingDoctor] = useState(false);

  function addSessions() {
    if (!form.date || !form.doctorId) return;
    const clinic = clinics.find((c) => c.id === form.clinicId)!;
    const doctor = doctors.find((d) => d.id === form.doctorId)!;
    const added = Array.from({ length: form.repeat }, (_, i) => ({
      date: addDays(form.date, i * 7), clinicId: clinic.id, clinicName: clinic.name, doctorId: doctor.id, doctorName: doctor.name, starts: form.starts, ends: form.ends,
    }));
    setSessions([...sessions, ...added].sort((a, b) => a.date.localeCompare(b.date)));
    setForm({ ...form, date: "" });
  }

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h3 className="mb-3 text-xl">الأطباء الزائرين</h3>
        <ul className="flex flex-col gap-2">
          {doctors.map((d) => (
            <li key={d.id} className="rounded-card border border-border/70 bg-card p-4 text-sm">
              <span className="block text-[15px]">{d.name}</span>
              <span className="text-xs text-muted-foreground">{d.title}{d.serviceNames.length ? ` · الخدمات: ${d.serviceNames.join("، ")}` : " · اربطي خدماتها من «الخدمات والأسعار»"}</span>
            </li>
          ))}
        </ul>
        {addingDoctor ? (
          <form onSubmit={(e) => { e.preventDefault(); if (newDoctor.name.trim().length < 2) return; setDoctors([...doctors, { id: `d-${Date.now()}`, name: newDoctor.name.trim(), title: newDoctor.title.trim(), serviceNames: [] }]); setAddingDoctor(false); setNewDoctor({ name: "", title: "" }); }} className="mt-3 grid gap-3 rounded-card border border-primary/30 bg-card p-4 sm:grid-cols-3">
            <input aria-label="الاسم" placeholder="الاسم" value={newDoctor.name} onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })} className={field} />
            <input aria-label="التخصص" placeholder="التخصص (مثلًا: تقويم الأسنان)" value={newDoctor.title} onChange={(e) => setNewDoctor({ ...newDoctor, title: e.target.value })} className={field} />
            <div className="flex gap-2"><Button type="submit" arrow>إضافة</Button><Button type="button" variant="outline" onClick={() => setAddingDoctor(false)}>تراجع</Button></div>
          </form>
        ) : (
          <Button variant="outline" className="mt-3" onClick={() => setAddingDoctor(true)}>
            <UserPlus className="size-4" aria-hidden />
            طبيب زائر جديد
          </Button>
        )}
      </section>

      <section>
        <h3 className="mb-1 text-xl">أيام الزيارة</h3>
        <p className="mb-4 text-sm text-muted-foreground">بهالأيام بتصير خدمات الطبيب الزائر متاحة للحجز بالموقع، بالعيادة والساعات اللي بتحدّديها.</p>
        <form onSubmit={(e) => { e.preventDefault(); addSessions(); }} className="grid gap-3 rounded-card border border-border/70 bg-card p-5 sm:grid-cols-6">
          <label className="text-xs sm:col-span-2">الطبيب
            <select value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })} className={`${field} mt-1`}>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label className="text-xs sm:col-span-2">العيادة
            <select value={form.clinicId} onChange={(e) => setForm({ ...form, clinicId: e.target.value })} className={`${field} mt-1`}>
              {clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="text-xs sm:col-span-2">التاريخ
            <input type="date" required min={today} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={`${field} mt-1`} />
          </label>
          <label className="text-xs sm:col-span-2">من<input type="time" value={form.starts} onChange={(e) => setForm({ ...form, starts: e.target.value })} className={`${field} mt-1`} /></label>
          <label className="text-xs sm:col-span-2">لـ<input type="time" value={form.ends} onChange={(e) => setForm({ ...form, ends: e.target.value })} className={`${field} mt-1`} /></label>
          <label className="text-xs sm:col-span-2">كرّري كل أسبوع
            <select value={form.repeat} onChange={(e) => setForm({ ...form, repeat: Number(e.target.value) })} className={`${field} mt-1`}>
              {[1, 2, 3, 4, 8].map((n) => <option key={n} value={n}>{n === 1 ? "مرة وحدة" : `${n} أسابيع`}</option>)}
            </select>
          </label>
          <div className="sm:col-span-6">
            <Button type="submit" arrow disabled={!form.date}>
              <CalendarPlus className="size-4" aria-hidden />
              أضيفي يوم الزيارة
            </Button>
          </div>
        </form>

        <ul className="mt-4 divide-y divide-border rounded-card border border-border/70 bg-card text-sm">
          {sessions.length === 0 && <li className="px-5 py-4 text-muted-foreground">ما في أيام زيارة قادمة.</li>}
          {sessions.map((s, i) => (
            <li key={`${s.date}-${s.clinicId}-${i}`} className="flex items-center justify-between gap-3 px-5 py-3">
              <span>
                {formatDay(`${s.date}T12:00:00Z`)} · {s.clinicName}
                <span className="block text-xs text-muted-foreground">{s.doctorName} · <span dir="ltr">{s.starts}–{s.ends}</span></span>
              </span>
              <button type="button" aria-label="حذف يوم الزيارة" onClick={() => setSessions(sessions.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="size-4" strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">إذا عندها مواعيد بيوم بدك تلغيه، استعملي «إغلاق يوم أو وقت» عشان تبلّغي المرضى.</p>
      </section>
    </div>
  );
}
