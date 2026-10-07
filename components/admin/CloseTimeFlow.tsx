"use client";

import { useState } from "react";
import { CalendarOff, CircleCheck } from "lucide-react";
import { Button } from "../Button";
import MessageList from "./MessageList";
// MOCK until A's closeTime / getAffectedAppointments / saveAnnouncement (#92)
import { useAdminActions } from "./AdminActions";
import { closureMessage } from "@/lib/messages";
import { hebronToIso } from "@/lib/mocks/dates";
import type { AdminAppointment } from "@/lib/mocks/admin-types";
import type { ActionResult, Announcement, Clinic } from "@/lib/mocks/types";

const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

// Task 5.17 (D-29): close a whole day or a few hours. Step 1: when. Step 2: who is affected and their ready messages.
type SaveAnnouncement = (next: { text: string; endsAt: string | null } | null) => Promise<ActionResult<Announcement | null>>;

export default function CloseTimeFlow({ clinics, today, saveAnnouncement }: { clinics: Clinic[]; today: string; saveAnnouncement: SaveAnnouncement }) {
  const { closeTime, affected: getAffectedAppointments } = useAdminActions();
  const [form, setForm] = useState({ clinicId: "all", from: today, to: today, allDay: true, startTime: "12:00", endTime: "14:00", reason: "", announce: true });
  const [affected, setAffected] = useState<AdminAppointment[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const range = () => {
    const [sh, sm] = (form.allDay ? "00:00" : form.startTime).split(":").map(Number);
    const [eh, em] = (form.allDay ? "23:59" : form.endTime).split(":").map(Number);
    return { startsAt: hebronToIso(form.from, sh, sm), endsAt: hebronToIso(form.allDay ? form.to : form.from, eh, em) };
  };

  async function save() {
    setPending(true);
    setError("");
    const { startsAt, endsAt } = range();
    const clinicId = form.clinicId === "all" ? undefined : form.clinicId;
    const result = await closeTime({ clinicId, startsAt, endsAt, reason: form.reason, announce: form.announce });
    if (!result.ok) {
      setPending(false);
      setError(result.error.message);
      return;
    }
    if (form.announce) {
      const where = clinicId ? clinics.find((c) => c.id === clinicId)!.name : "العيادة";
      await saveAnnouncement({ text: `${where} مغلقة ${form.allDay ? "" : `من ${form.startTime} إلى ${form.endTime} `}${form.reason ? `(${form.reason})` : ""}`.trim(), endsAt });
    }
    setAffected(await getAffectedAppointments({ clinicId, startsAt, endsAt }));
    setPending(false);
  }

  if (affected) {
    return (
      <div>
        <p className="mb-6 flex items-center gap-2 rounded-field bg-secondary px-4 py-3 text-sm">
          <CircleCheck className="size-5 text-primary" strokeWidth={1.5} aria-hidden />
          تمّ الإغلاق. ما بتطلع أوقات للحجز بهالفترة{form.announce ? "، والإعلان ظاهر بالموقع" : ""}.
        </p>
        {affected.length === 0 ? (
          <p className="text-sm text-muted-foreground">ما في مواعيد بهالفترة. ما في حدا لازم تبلّغيه.</p>
        ) : (
          <>
            <h2 className="mb-1 text-xl">{affected.length} مواعيد متأثرة</h2>
            <p className="mb-4 text-sm text-muted-foreground">انلغوا. بلّغي كل مريض برسالة جاهزة، وهو بيقدر يختار وقت جديد.</p>
            <MessageList items={affected.map((a) => ({ id: a.id, name: a.patient.name, phone: a.patient.phone, startsAt: a.startsAt, detail: a.clinicName.replace("عيادة ", ""), text: closureMessage(a, form.reason) }))} />
          </>
        )}
        <Button variant="outline" className="mt-6" onClick={() => setAffected(null)}>إغلاق فترة ثانية</Button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid gap-4 rounded-card border border-border/70 bg-card p-5 sm:grid-cols-2">
      <label className="text-sm sm:col-span-2">
        العيادة
        <select value={form.clinicId} onChange={(e) => setForm({ ...form, clinicId: e.target.value })} className={`${field} mt-1.5`}>
          <option value="all">العيادتين</option>
          {clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <div role="radiogroup" aria-label="المدة" className="inline-flex w-fit rounded-full border border-border p-1 text-sm sm:col-span-2">
        {[[true, "يوم كامل أو أكثر"], [false, "ساعات"]].map(([v, label]) => (
          <button key={String(v)} type="button" role="radio" aria-checked={form.allDay === v} onClick={() => setForm({ ...form, allDay: v as boolean })} className="rounded-full px-4 py-1.5 aria-checked:bg-primary aria-checked:text-primary-foreground">
            {label as string}
          </button>
        ))}
      </div>
      <label className="text-sm">
        {form.allDay ? "من يوم" : "اليوم"}
        <input type="date" required value={form.from} min={today} onChange={(e) => setForm({ ...form, from: e.target.value, to: e.target.value > form.to ? e.target.value : form.to })} className={`${field} mt-1.5`} />
      </label>
      {form.allDay ? (
        <label className="text-sm">
          لحد يوم
          <input type="date" required value={form.to} min={form.from} onChange={(e) => setForm({ ...form, to: e.target.value })} className={`${field} mt-1.5`} />
        </label>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">من<input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className={`${field} mt-1.5`} /></label>
          <label className="text-sm">لـ<input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className={`${field} mt-1.5`} /></label>
        </div>
      )}
      <label className="text-sm sm:col-span-2">
        السبب (اختياري، بيطلع بالرسائل والإعلان)
        <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="ظرف طارئ، إجازة، مؤتمر…" className={`${field} mt-1.5`} />
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" checked={form.announce} onChange={(e) => setForm({ ...form, announce: e.target.checked })} className="size-4 accent-primary" />
        أظهر إعلانًا بأعلى الموقع لحد ما تخلص الفترة
      </label>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" pending={pending}>
          <CalendarOff className="size-4" aria-hidden />
          أغلقي وشوفي المواعيد المتأثرة
        </Button>
      </div>
    </form>
  );
}
