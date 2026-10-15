"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Check, Clock, MapPin, Stethoscope } from "lucide-react";
import { Button } from "../Button";
import ServiceIcon from "../ServiceIcon";
import PhoneField, { toE164 } from "./PhoneField";
import { formatDate, formatDays, formatTime, hebronHour } from "../format";
import { LAST_REQUEST_KEY } from "../site-links";
// Server Actions: the server decides which days and times are free (D-30); the browser only shows them.
import { bookAppointment, fetchAvailableSlots, fetchOpenDays } from "@/lib/actions/booking";
import type { Slot } from "@/lib/queries/types";
import type { Clinic, DoctorCard, ServiceCard, VisitingDay } from "@/lib/queries/types";

// The doctor step is left out while there is one doctor (D-20). Add "doctor" after "service" when a second one joins.
const STEPS = ["clinic", "service", "day", "time", "info", "confirm"] as const;
// "عندي ألم" books this service (the check-up); without it in the clinic, the choice isn't shown
const PAIN_SERVICE_SLUG = "checkup";
type Step = (typeof STEPS)[number];

const STEP_TITLES: Record<Step, string> = {
  clinic: "اختر العيادة",
  service: "اختر الخدمة",
  day: "اختر اليوم",
  time: "اختر الوقت",
  info: "معلوماتك",
  confirm: "راجع طلبك",
};

type BookingStepsProps = {
  clinics: Clinic[];
  services: ServiceCard[];
  doctors: DoctorCard[];
  /** serviceId → visit days, for services done by a visiting doctor (D-28) */
  visiting: Record<string, VisitingDay[]>;
  initialClinic?: string; // slug from ?clinic=
  initialService?: string; // slug from ?service=
};

export default function BookingSteps({ clinics, services, doctors, visiting, initialClinic, initialService }: BookingStepsProps) {
  const router = useRouter();
  const presetClinic = clinics.find((c) => c.slug === initialClinic);
  const presetService = services.find((s) => s.slug === initialService);

  const [clinicId, setClinicId] = useState(presetClinic?.id ?? (clinics.length === 1 ? clinics[0].id : ""));
  const [serviceId, setServiceId] = useState(
    presetService && (!presetClinic || presetService.clinicIds.includes(presetClinic.id)) ? presetService.id : "",
  );
  const [date, setDate] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState({ code: "+970", local: "" });
  const [note, setNote] = useState("");
  // "عندي ألم": a patient who only knows it hurts books the check-up and describes the pain (sent as the note)
  const [pain, setPain] = useState(false);
  const [step, setStep] = useState<Step>(() => (!clinicId ? "clinic" : !serviceId ? "service" : "day"));
  const [errors, setErrors] = useState<{ name?: string; phone?: string; note?: string }>({});
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  const clinic = clinics.find((c) => c.id === clinicId);
  const service = services.find((s) => s.id === serviceId);
  const clinicServices = services.filter((s) => !clinicId || s.clinicIds.includes(clinicId));
  const painService = clinicServices.find((s) => s.slug === PAIN_SERVICE_SLUG);
  const serviceLabel = pain ? "عندي ألم (فحص)" : service?.name.ar;
  const clinicsForService = presetService && !clinicId ? clinics.filter((c) => presetService.clinicIds.includes(c.id)) : clinics;

  // Days and times come from the server. Each result is stored with the key it answers, so a stale answer
  // never shows for a new choice, and "loading" is simply "no answer for this key yet".
  const daysKey = clinicId && serviceId ? `${clinicId}|${serviceId}` : "";
  const [slotsVersion, setSlotsVersion] = useState(0); // bumped after "slot_taken" to ask again
  const slotsKey = daysKey && date ? `${daysKey}|${date}|${slotsVersion}` : "";
  const [daysResult, setDaysResult] = useState<{ key: string; days: { date: string; open: boolean }[] }>({ key: "", days: [] });
  const [slotsResult, setSlotsResult] = useState<{ key: string; slots: Slot[] }>({ key: "", slots: [] });

  useEffect(() => {
    if (!daysKey) return;
    let alive = true;
    fetchOpenDays({ clinicId, serviceId }).then((days) => alive && setDaysResult({ key: daysKey, days }));
    return () => {
      alive = false;
    };
  }, [daysKey, clinicId, serviceId]);

  useEffect(() => {
    if (!slotsKey) return;
    let alive = true;
    fetchAvailableSlots({ clinicId, serviceId, date }).then((slots) => alive && setSlotsResult({ key: slotsKey, slots }));
    return () => {
      alive = false;
    };
  }, [slotsKey, clinicId, serviceId, date]);

  const daysLoading = daysResult.key !== daysKey;
  const days = daysLoading ? [] : daysResult.days;
  const slotsLoading = slotsResult.key !== slotsKey;
  const slots = slotsLoading ? [] : slotsResult.slots;

  const index = STEPS.indexOf(step);
  const go = (next: Step) => {
    setNotice("");
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  function pickClinic(id: string) {
    setClinicId(id);
    if (service && !service.clinicIds.includes(id)) {
      setServiceId("");
      setPain(false);
    }
    setDate("");
    setStartsAt("");
    go(service && service.clinicIds.includes(id) ? "day" : "service");
  }

  function validateInfo() {
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "اكتب اسمك (حرفان على الأقل).";
    if (!toE164(phone.code, phone.local)) next.phone = "اكتب رقم موبايل صحيح، مثل 0591234567.";
    if (pain && note.trim().length < 5) next.note = "احكِ لنا باختصار وين الألم ومن قديش.";
    setErrors(next);
    return !next.name && !next.phone && !next.note;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending || !clinic || !service) return;
    setPending(true);
    const result = await bookAppointment({
      clinicId: clinic.id,
      serviceId: service.id,
      doctorId: doctors.length === 1 ? doctors[0].id : undefined,
      startsAt,
      patient: { name: name.trim(), phone: toE164(phone.code, phone.local)!, note: pain ? `ألم: ${note.trim()}` : note.trim() || undefined },
    });
    setPending(false);

    if (result.ok) {
      try {
        sessionStorage.setItem(
          LAST_REQUEST_KEY,
          JSON.stringify({ ...result.data, serviceName: serviceLabel, clinicArea: clinic.area }),
        );
      } catch {
        // the done page falls back to the number only
      }
      router.push(`/book/done?n=${result.data.number}`);
    } else if (result.error.code === "slot_taken") {
      // Gentle message, back to the times, name and phone stay (FRONTEND.md, section 7).
      setStartsAt("");
      setSlotsVersion((v) => v + 1); // fresh times from the server
      setStep("time");
      setNotice("للأسف، سبقك أحدهم إلى هذا الوقت قبل لحظات. اختر وقتًا آخر، ومعلوماتك محفوظة.");
    } else {
      setNotice(result.error.message);
    }
  }

  const morning = slots.filter((s) => hebronHour(s.startsAt) < 12);
  const evening = slots.filter((s) => hebronHour(s.startsAt) >= 12);

  return (
    <div>
      {/* Progress */}
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            الخطوة {index + 1} من {STEPS.length}
          </span>
          {index > 0 && (
            <button type="button" onClick={() => go(STEPS[index - 1])} className="flex items-center gap-1 text-primary hover:underline">
              <ArrowRight className="size-3.5" aria-hidden />
              رجوع
            </button>
          )}
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <h1 className="mb-2 text-3xl sm:text-4xl">{STEP_TITLES[step]}</h1>

      {notice && (
        <p role="alert" className="my-5 rounded-field border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          {notice}
        </p>
      )}

      {/* 1. Clinic */}
      {step === "clinic" && (
        <div className="mt-6 grid gap-3">
          {clinicsForService.map((c) => (
            <Choice key={c.id} selected={c.id === clinicId} onClick={() => pickClinic(c.id)}>
              <span className="block font-display text-xl">{c.name}</span>
              <span className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="size-4" strokeWidth={1.5} aria-hidden />
                {c.area}
              </span>
              <span className="mt-1 flex items-center gap-2 text-sm">
                <CalendarDays className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
                {formatDays(c.days)}، {c.hoursText}
              </span>
            </Choice>
          ))}
        </div>
      )}

      {/* 2. Service */}
      {step === "service" && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {clinicServices.map((s) => (
            <Choice
              key={s.id}
              selected={!pain && s.id === serviceId}
              onClick={() => {
                setPain(false);
                setServiceId(s.id);
                setDate("");
                setStartsAt("");
                go("day");
              }}
            >
              <span className="flex items-center gap-3">
                <ServiceIcon name={s.icon} className="size-5 shrink-0 text-primary" />
                <span>
                  <span className="block text-[15px] font-medium">{s.name.ar}</span>
                  <span className="text-xs text-muted-foreground">{s.category} · حوالي {s.durationMin} دقيقة</span>
                </span>
              </span>
            </Choice>
          ))}
          {painService && (
            <Choice
              selected={pain}
              onClick={() => {
                setPain(true);
                setServiceId(painService.id);
                setDate("");
                setStartsAt("");
                go("day");
              }}
            >
              <span className="flex items-center gap-3">
                <Stethoscope className="size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden />
                <span>
                  <span className="block text-[15px] font-medium">عندي ألم ومش متأكد شو بحتاج</span>
                  <span className="text-xs text-muted-foreground">فحص، وبتحكيلنا عن الألم · حوالي {painService.durationMin} دقيقة</span>
                </span>
              </span>
            </Choice>
          )}
        </div>
      )}

      {/* 3. Day */}
      {step === "day" && clinic && (
        <>
          <p className="text-sm text-muted-foreground">
            {service && visiting[service.id]
              ? `${service.name.ar} متاح في أيام زيارة ${visiting[service.id][0].doctorName} فقط.`
              : `${clinic.name} تستقبل المرضى أيام ${formatDays(clinic.days)}.`}
          </p>
          <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-5" aria-busy={daysLoading}>
            {daysLoading && Array.from({ length: 10 }, (_, i) => <span key={i} className="min-h-18 animate-pulse rounded-field bg-muted" aria-hidden />)}
            {days.map((d) => {
              const iso = `${d.date}T12:00:00Z`;
              const [weekdayName, dayMonth] = formatDate(iso).split("، ");
              return (
                <button
                  key={d.date}
                  type="button"
                  disabled={!d.open}
                  aria-pressed={d.date === date}
                  onClick={() => {
                    setDate(d.date);
                    setStartsAt("");
                    go("time");
                  }}
                  className="flex min-h-18 flex-col items-center justify-center rounded-field border border-border bg-card px-2 py-2 text-center transition-colors hover:border-primary disabled:cursor-not-allowed disabled:border-transparent disabled:bg-muted/60 disabled:text-muted-foreground/60 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  <span className="text-sm font-medium">{weekdayName}</span>
                  <span className="text-xs opacity-80">{d.open ? dayMonth : "مغلق"}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* 4. Time */}
      {step === "time" && (
        <>
          <p className="text-sm text-muted-foreground">{formatDate(`${date}T12:00:00Z`)}، بتوقيت فلسطين.</p>
          {slotsLoading ? (
            <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-busy>
              {Array.from({ length: 8 }, (_, i) => <span key={i} className="h-12 animate-pulse rounded-field bg-muted" aria-hidden />)}
            </div>
          ) : slots.length === 0 ? (
            <p className="mt-6 rounded-field bg-muted px-4 py-5 text-sm">لا توجد مواعيد متاحة في هذا اليوم، جرّب يومًا آخر.</p>
          ) : (
            [
              { label: "صباحًا", list: morning },
              { label: "مساءً", list: evening },
            ].map(
              (group) =>
                group.list.length > 0 && (
                  <div key={group.label} className="mt-6">
                    <h2 className="mb-3 font-sans text-sm text-muted-foreground">{group.label}</h2>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {group.list.map((slot) => (
                        <button
                          key={slot.startsAt}
                          type="button"
                          aria-pressed={slot.startsAt === startsAt}
                          onClick={() => {
                            setStartsAt(slot.startsAt);
                            go("info");
                          }}
                          className="h-12 rounded-field border border-border bg-card text-[15px] transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                        >
                          {formatTime(slot.startsAt)}
                        </button>
                      ))}
                    </div>
                  </div>
                ),
            )
          )}
        </>
      )}

      {/* 5. Info */}
      {step === "info" && (
        <form
          className="mt-6 flex flex-col gap-5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (validateInfo()) go("confirm");
          }}
        >
          <div>
            <label htmlFor="b-name" className="mb-2 block text-sm">الاسم الكامل</label>
            <input
              id="b-name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => name && validateInfo()}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "b-name-error" : undefined}
              className="h-12 w-full rounded-field border border-border bg-card px-4 text-[15px] focus:border-primary focus:outline-none aria-[invalid=true]:border-destructive"
            />
            {errors.name && <p id="b-name-error" className="mt-1.5 text-xs text-destructive">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="b-phone" className="mb-2 block text-sm">رقم الموبايل</label>
            <PhoneField
              id="b-phone"
              code={phone.code}
              local={phone.local}
              onChange={setPhone}
              invalid={!!errors.phone}
              describedBy={errors.phone ? "b-phone-error" : "b-phone-hint"}
            />
            {errors.phone ? (
              <p id="b-phone-error" className="mt-1.5 text-xs text-destructive">{errors.phone}</p>
            ) : (
              <p id="b-phone-hint" className="mt-1.5 text-xs text-muted-foreground">نتواصل معك على هذا الرقم لتأكيد الموعد.</p>
            )}
          </div>
          <div>
            <label htmlFor="b-note" className="mb-2 block text-sm">
              {pain ? "صِف الألم" : <>ملاحظة <span className="text-muted-foreground">(اختياري)</span></>}
            </label>
            <textarea
              id="b-note"
              rows={3}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={pain ? "مثلًا: ضرس تحت عاليمين، بوجع مع البارد من يومين" : undefined}
              aria-invalid={!!errors.note}
              aria-describedby="b-note-hint"
              className="w-full rounded-field border border-border bg-card px-4 py-3 text-[15px] focus:border-primary focus:outline-none aria-[invalid=true]:border-destructive"
            />
            {errors.note ? (
              <p id="b-note-hint" role="alert" className="mt-1.5 text-xs text-destructive">{errors.note}</p>
            ) : (
              <p id="b-note-hint" className="mt-1.5 text-xs text-muted-foreground">
                {pain ? "باختصار: وين الألم ومن قديش. بيساعد الدكتورة تجهّز لزيارتك." : "يُرجى عدم كتابة معلومات طبية مفصّلة."} ({note.length}/200)
              </p>
            )}
          </div>
          <Button type="submit" size="lg" arrow className="mt-2 w-full sm:w-auto">
            التالي
          </Button>
        </form>
      )}

      {/* 6. Confirm */}
      {step === "confirm" && clinic && service && (
        <form onSubmit={submit} className="mt-6">
          <dl className="divide-y divide-border rounded-card border border-border bg-card text-sm">
            <SummaryRow label="العيادة" value={clinic.name} onEdit={() => go("clinic")} />
            <SummaryRow label="الخدمة" value={serviceLabel} onEdit={() => go("service")} />
            {pain && <SummaryRow label="الألم" value={note.trim()} onEdit={() => go("info")} />}
            <SummaryRow
              label="الموعد"
              value={
                <span className="flex items-center gap-2">
                  <Clock className="size-4 text-primary" strokeWidth={1.5} aria-hidden />
                  {formatDate(startsAt)}، {formatTime(startsAt)}
                </span>
              }
              onEdit={() => go("day")}
            />
            <SummaryRow
              label="الاسم والرقم"
              value={
                <>
                  {name} · <span dir="ltr">{toE164(phone.code, phone.local)}</span>
                </>
              }
              onEdit={() => go("info")}
            />
          </dl>
          <p className="mt-5 flex items-start gap-2 text-sm text-muted-foreground">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            هذا طلب موعد: تراجعه الدكتورة وتؤكّده، ويصلك الرد على واتساب.
          </p>
          <Button type="submit" size="lg" arrow pending={pending} className="mt-6 w-full sm:w-auto">
            إرسال الطلب
          </Button>
        </form>
      )}
    </div>
  );
}

function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="w-full rounded-card border border-border bg-card p-5 text-start transition-colors hover:border-primary aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
    >
      {children}
    </button>
  );
}

function SummaryRow({ label, value, onEdit }: { label: string; value: React.ReactNode; onEdit: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div>
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-1 text-[15px]">{value}</dd>
      </div>
      <button type="button" onClick={onEdit} className="shrink-0 text-xs text-primary hover:underline">
        تعديل
      </button>
    </div>
  );
}
