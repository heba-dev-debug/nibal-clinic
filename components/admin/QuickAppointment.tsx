"use client";

import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, Plus, UserPlus, X } from "lucide-react";
import { Button } from "../Button";
import PatientMessageButton from "./PatientMessageButton";
import { formatClock, formatDay, formatPhone } from "./admin-format";
import PhoneField, { fromAnyPhone, toE164 } from "../booking/PhoneField";
import ContactPickButton from "./ContactPickButton";
import { useAdminActions } from "./AdminActions";
import { useLoaded } from "./use-loaded";
import type { PatientMessage } from "@/lib/actions/types";
import type { Clinic, ServiceCard } from "@/lib/queries/types";

type PatientLite = { id: string; name: string; phone: string };
type Props = { patients: PatientLite[]; clinics: Clinic[]; services: ServiceCard[] };

const field = "h-12 w-full rounded-field border border-border bg-background px-4 text-[15px] focus:border-primary focus:outline-none";

// Task 5.16 (R-10, D-29): a patient called, or is standing at the desk. Three short steps, confirmed straight away.
export default function QuickAppointment({ patients, clinics, services }: Props) {
  const [open, setOpen] = useState(false);
  // The trigger lives in the top bar, whose backdrop blur would trap position:fixed children,
  // so the floating button and the dialog render into <body>.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  return (
    <>
      <Button onClick={() => setOpen(true)} className="hidden h-10 px-4 md:inline-flex">
        <Plus className="size-4" aria-hidden />
        موعد
      </Button>
      {/* phone: floating button above the bottom tabs */}
      {mounted && createPortal(
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="موعد جديد"
        className="fixed bottom-20 left-4 z-30 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg md:hidden"
      >
        <Plus className="size-6" aria-hidden />
      </button>,
      document.body)}
      {open && mounted && createPortal(<Dialog patients={patients} clinics={clinics} services={services} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Dialog({ patients, clinics, services, onClose }: Props & { onClose: () => void }) {
  const { createManualAppointment, openDays, slots: freeTimes } = useAdminActions();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [q, setQ] = useState("");
  const [patient, setPatient] = useState<PatientLite | null>(null);
  const [newPatient, setNewPatient] = useState({ name: "", code: "+970", local: "" });
  const [clinicId, setClinicId] = useState(clinics[0]?.id ?? "");
  const [serviceId, setServiceId] = useState("");
  const [walkIn, setWalkIn] = useState(false);
  // "ألم": the patient only knows it hurts; books the check-up with a short description of the pain (sent as the note)
  const [pain, setPain] = useState(false);
  const [painNote, setPainNote] = useState("");
  const [date, setDate] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState<{ id: string; msg: PatientMessage; summary: string } | null>(null);

  const query = q.trim();
  const digits = query.replace(/\D/g, "").replace(/^0/, "");
  const matches = query.length >= 2 ? patients.filter((p) => p.name.includes(query) || (digits.length > 2 && p.phone.includes(digits))).slice(0, 5) : [];
  const clinicServices = services.filter((s) => s.clinicIds.includes(clinicId));
  const painService = clinicServices.find((s) => s.slug === "checkup");
  const days = (useLoaded(clinicId && serviceId ? `${clinicId}|${serviceId}` : "", () => openDays({ clinicId, serviceId, days: 21 })) ?? [])
    .filter((d) => d.open).slice(0, 10);
  const slots = useLoaded(date ? `${clinicId}|${serviceId}|${date}` : "", () => freeTimes({ clinicId, serviceId, date })) ?? [];

  const newPhone = toE164(newPatient.code, newPatient.local);
  const chosen = patient ?? (newPatient.name.trim().length >= 2 && newPhone ? { name: newPatient.name.trim(), phone: newPhone } : null);

  async function save() {
    if (!chosen || !serviceId) return;
    const when = walkIn ? new Date().toISOString() : startsAt;
    if (!when) return;
    setPending(true);
    setError("");
    const result = await createManualAppointment({
      patient: chosen, clinicId, serviceId, startsAt: when, source: walkIn ? "walk_in" : "phone",
      note: pain && painNote.trim() ? `ألم: ${painNote.trim()}` : undefined,
    });
    setPending(false);
    if (result.ok) {
      const a = result.data.appointment;
      setMessage({ id: a.id, msg: result.data.patientMessage, summary: `${a.patient.name} · ${a.serviceName} · ${formatDay(a.startsAt)}، ${formatClock(a.startsAt)}` });
      setStep(4);
    } else setError(result.error.message);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-primary-deep/30 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="موعد جديد" onClick={(e) => e.stopPropagation()} className="max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-card bg-card p-6 shadow-xl sm:rounded-card">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-2xl">{step === 4 ? "تمّ تسجيل الموعد" : "موعد جديد"}</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-9 place-items-center rounded-full hover:bg-muted">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {step < 4 && (
          <ol className="mb-5 flex gap-2 text-xs" aria-label="الخطوات">
            {["المريض", "الخدمة", "الوقت"].map((label, i) => (
              <li key={label} className={`flex-1 border-t-2 pt-1.5 ${step >= i + 1 ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{label}</li>
            ))}
          </ol>
        )}

        {step === 1 && (
          <div>
            <label htmlFor="qa-search" className="mb-2 block text-sm">ابحثي بالاسم أو الرقم</label>
            <input id="qa-search" autoFocus value={q} onChange={(e) => { setQ(e.target.value); setPatient(null); }} className={field} />
            {matches.length > 0 && (
              <ul className="mt-2 divide-y divide-border rounded-field border border-border">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => { setPatient(p); setStep(2); }} className="flex w-full justify-between px-4 py-3 text-start text-sm hover:bg-muted">
                      {p.name}
                      <span className="text-muted-foreground" dir="ltr">{formatPhone(p.phone)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <fieldset className="mt-5 rounded-field bg-muted/60 p-4">
              <legend className="flex items-center gap-2 px-1 text-sm">
                <UserPlus className="size-4 text-primary" aria-hidden />
                مريض جديد
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <input aria-label="الاسم" placeholder="الاسم" name="name" autoComplete="name" value={newPatient.name} onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })} className={field} />
                <PhoneField id="quick-phone" code={newPatient.code} local={newPatient.local} onChange={(p) => setNewPatient({ ...newPatient, ...p })} />
              </div>
              <ContactPickButton onPick={(c) => setNewPatient({ name: c.name || newPatient.name, ...(c.tel ? fromAnyPhone(c.tel, newPatient.code) : { code: newPatient.code, local: newPatient.local }) })} />
              <Button className="mt-3" disabled={!chosen || !!patient} arrow onClick={() => setStep(2)}>التالي</Button>
            </fieldset>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="mb-4 text-sm text-muted-foreground">{chosen?.name}</p>
            <div role="radiogroup" aria-label="العيادة" className="mb-4 grid grid-cols-2 gap-2">
              {clinics.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={clinicId === c.id} onClick={() => { setClinicId(c.id); setServiceId(""); setPain(false); setDate(""); setStartsAt(""); }} className="h-12 rounded-field border border-border text-sm aria-checked:border-primary aria-checked:bg-primary aria-checked:text-primary-foreground">
                  {c.name.replace("عيادة ", "")}
                </button>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {clinicServices.map((s) => (
                <button key={s.id} type="button" aria-pressed={!pain && serviceId === s.id} onClick={() => { setPain(false); setServiceId(s.id); setDate(""); setStartsAt(""); setStep(3); }} className="rounded-field border border-border px-4 py-3 text-start text-sm aria-pressed:border-primary aria-pressed:bg-secondary">
                  {s.name.ar}
                </button>
              ))}
              {painService && (
                <button type="button" aria-pressed={pain} onClick={() => { setPain(true); setServiceId(painService.id); setDate(""); setStartsAt(""); setStep(3); }} className="rounded-field border border-border px-4 py-3 text-start text-sm aria-pressed:border-primary aria-pressed:bg-secondary">
                  ألم (مش معروف شو بحتاج) <span className="text-xs text-muted-foreground">· فحص</span>
                </button>
              )}
            </div>
            <button type="button" onClick={() => setStep(1)} className="mt-4 text-xs text-primary">رجوع</button>
          </div>
        )}

        {step === 3 && (
          <div>
            <label className="mb-4 flex items-center gap-2 rounded-field bg-secondary p-3 text-sm">
              <input type="checkbox" checked={walkIn} onChange={(e) => setWalkIn(e.target.checked)} className="size-4 accent-primary" />
              المريض حاضر الآن (يُسجَّل «وصل» بهالوقت)
            </label>
            {!walkIn && (
              <>
                {days.length === 0 && <p className="text-sm text-muted-foreground">ما في أوقات فاضية قريبة لهالخدمة بهالعيادة.</p>}
                <div className="flex flex-wrap gap-2">
                  {days.map((d) => (
                    <button key={d.date} type="button" aria-pressed={date === d.date} onClick={() => { setDate(d.date); setStartsAt(""); }} className="rounded-full border border-border px-3 py-1.5 text-xs aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                      {formatDay(`${d.date}T12:00:00Z`)}
                    </button>
                  ))}
                </div>
                {date && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {slots.map((s) => (
                      <button key={s.startsAt} type="button" aria-pressed={startsAt === s.startsAt} onClick={() => setStartsAt(s.startsAt)} className="h-11 rounded-field border border-border text-sm aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                        {formatClock(s.startsAt)}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            {pain && (
              <div className="mt-4">
                <label htmlFor="qa-pain" className="mb-1.5 block text-sm">وصف الألم</label>
                <textarea id="qa-pain" rows={2} maxLength={190} value={painNote} onChange={(e) => setPainNote(e.target.value)}
                  placeholder="مثلًا: ضرس تحت عاليمين، بوجع مع البارد من يومين"
                  className="w-full rounded-field border border-border bg-card px-3 py-2 text-sm focus:border-primary focus:outline-none" />
              </div>
            )}
            {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
            <div className="mt-5 flex items-center gap-3">
              <Button size="lg" arrow pending={pending} disabled={!walkIn && !startsAt} onClick={save}>حفظ الموعد</Button>
              <button type="button" onClick={() => setStep(2)} className="text-xs text-primary">رجوع</button>
            </div>
          </div>
        )}

        {step === 4 && message && (
          <div>
            <p className="mb-4 flex items-center gap-2 text-sm">
              <CircleCheck className="size-5 text-primary" strokeWidth={1.5} aria-hidden />
              {message.summary}
            </p>
            <PatientMessageButton appointmentId={message.id} message={message.msg} />
            <div className="mt-5 flex gap-2">
              <Button variant="outline" onClick={() => { setStep(1); setQ(""); setPatient(null); setNewPatient({ name: "", code: "+970", local: "" }); setServiceId(""); setDate(""); setStartsAt(""); setWalkIn(false); setMessage(null); }}>
                موعد ثاني
              </Button>
              <Button onClick={onClose}>تمّ</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
