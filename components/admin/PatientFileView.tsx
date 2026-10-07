"use client";

import { useState, type FormEvent } from "react";
import { Lock, Phone, Plus } from "lucide-react";
import { Button } from "../Button";
import StatusBadge from "../account/StatusBadge";
import WhatsAppIcon from "../WhatsAppIcon";
import { whatsappUrl } from "../site-links";
import { formatClock, formatDay, formatMoney, formatPhone, formatShortDate } from "./admin-format";
import { addPayment } from "@/lib/mocks/admin"; // MOCK until A's lib/actions/admin/finance.ts and patients.ts
import type { Payment, PatientFile, Visit } from "@/lib/mocks/admin-types";

type Tab = "visits" | "finance" | "appointments";

const METHOD: Record<Payment["method"], string> = { cash: "نقدًا", card: "بطاقة", transfer: "تحويل", other: "أخرى" };
const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

// Tasks 5.11 and 5.12 (R-4, R-5): one patient, from first booking to follow-up and payment.
// Medical and finance parts arrive as null when the staff member lacks the permission (D-27); the UI then shows a lock.
export default function PatientFileView({ file, services }: { file: PatientFile; services: string[] }) {
  const [tab, setTab] = useState<Tab>("visits");
  const [visits, setVisits] = useState(file.visits);
  const [finance, setFinance] = useState(file.finance);
  const p = file.patient;

  return (
    <div>
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl">{p.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground" dir="ltr">
            <span className="block text-start">{formatPhone(p.phone)}</span>
          </p>
          {p.generalNotes && <p className="mt-2 text-sm">{p.generalNotes}</p>}
        </div>
        <div className="flex gap-2">
          <a href={`tel:${p.phone}`} className="grid size-11 place-items-center rounded-full border border-border text-primary hover:bg-muted" aria-label="اتصال">
            <Phone className="size-4" strokeWidth={1.5} aria-hidden />
          </a>
          <a href={whatsappUrl(p.phone)} target="_blank" rel="noopener noreferrer" className="grid size-11 place-items-center rounded-full border border-border text-primary hover:bg-muted" aria-label="واتساب">
            <WhatsAppIcon className="size-5" />
          </a>
        </div>
      </div>

      {finance && (
        <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[
            ["التكلفة", finance.totalCost],
            ["المدفوع", finance.totalPaid],
            ["المتبقي", finance.balance],
          ].map(([label, value]) => (
            <div key={label} className={`rounded-card border bg-card p-4 ${label === "المتبقي" && Number(value) > 0 ? "border-accent/60" : "border-border/70"}`}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-lg font-medium" dir="ltr">{formatMoney(Number(value))}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* tabs */}
      <div role="tablist" className="mt-8 flex gap-1 border-b border-border text-sm">
        {(
          [
            ["visits", "الزيارات والمعاينة"],
            ["finance", "المالية"],
            ["appointments", "المواعيد"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className="-mb-px border-b-2 border-transparent px-4 py-3 text-muted-foreground aria-selected:border-primary aria-selected:font-medium aria-selected:text-primary"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="pt-6">
        {tab === "visits" &&
          (visits === null ? (
            <Locked text="الملف الطبي للدكتورة ومن لديه صلاحية «medical» فقط." />
          ) : (
            <VisitsPanel visits={visits} services={services} onAdd={(v) => setVisits([v, ...visits])} />
          ))}

        {tab === "finance" &&
          (finance === null ? (
            <Locked text="المالية للدكتورة ومن لديه صلاحية «finance» فقط." />
          ) : (
            <FinancePanel
              patientId={p.id}
              payments={finance.payments}
              onPaid={(pay) =>
                setFinance({ ...finance, totalPaid: finance.totalPaid + pay.amount, balance: Math.max(0, finance.balance - pay.amount), payments: [pay, ...finance.payments] })
              }
            />
          ))}

        {tab === "appointments" && (
          <ul className="divide-y divide-border rounded-card border border-border/70 bg-card">
            {[...file.appointments].reverse().map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span>
                  {formatDay(a.startsAt)}، {formatClock(a.startsAt)}
                  <span className="block text-xs text-muted-foreground">{a.serviceName} · {a.clinicName}</span>
                </span>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Locked({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-2 rounded-card border border-border/70 bg-card p-6 text-sm text-muted-foreground">
      <Lock className="size-4" strokeWidth={1.5} aria-hidden />
      {text}
    </p>
  );
}

function VisitsPanel({ visits, services, onAdd }: { visits: Visit[]; services: string[]; onAdd: (v: Visit) => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ diagnosis: "", notes: "", plan: "", service: services[0] ?? "", tooth: "", cost: "", done: true });

  function save(e: FormEvent) {
    e.preventDefault();
    // MOCK: A's saveVisit() + saveProcedure() store this and log the access (D-13).
    onAdd({
      id: `v-new-${Date.now()}`,
      date: new Date().toISOString(),
      clinicName: "عيادة دير أبو ضعيف",
      doctorName: "الدكتورة نبال محاسنة",
      diagnosis: form.diagnosis || null,
      medicalNotes: form.notes || null,
      treatmentPlan: form.plan || null,
      procedures: form.cost
        ? [{ id: `pr-new-${Date.now()}`, serviceName: form.service, tooth: form.tooth || null, description: null, cost: Number(form.cost), status: form.done ? "done" : "planned" }]
        : [],
    });
    setOpen(false);
    setForm({ ...form, diagnosis: "", notes: "", plan: "", tooth: "", cost: "" });
  }

  return (
    <div>
      {open ? (
        <form onSubmit={save} className="mb-6 grid gap-4 rounded-card border border-primary/30 bg-card p-5 sm:grid-cols-2">
          <h3 className="text-xl sm:col-span-2">معاينة جديدة</h3>
          <label className="text-sm sm:col-span-2">
            التشخيص
            <textarea rows={2} value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} className={`${field} mt-1.5 h-auto py-2`} />
          </label>
          <label className="text-sm">
            ملاحظات طبية
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`${field} mt-1.5 h-auto py-2`} />
          </label>
          <label className="text-sm">
            الخطة العلاجية
            <textarea rows={2} value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} className={`${field} mt-1.5 h-auto py-2`} />
          </label>
          <fieldset className="grid gap-3 rounded-field bg-muted/60 p-4 sm:col-span-2 sm:grid-cols-4">
            <legend className="px-1 text-sm">الإجراء</legend>
            <label className="text-xs sm:col-span-2">
              الخدمة
              <select value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className={`${field} mt-1`}>
                {services.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="text-xs">
              السن (اختياري)
              <input value={form.tooth} onChange={(e) => setForm({ ...form, tooth: e.target.value })} dir="ltr" placeholder="36" className={`${field} mt-1`} />
            </label>
            <label className="text-xs">
              التكلفة ₪
              <input type="number" min={0} inputMode="decimal" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} dir="ltr" className={`${field} mt-1`} />
            </label>
            <label className="flex items-center gap-2 text-xs sm:col-span-4">
              <input type="checkbox" checked={form.done} onChange={(e) => setForm({ ...form, done: e.target.checked })} className="size-4 accent-primary" />
              انعمل بهذه الزيارة (وإلا: مخطّط)
            </label>
          </fieldset>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" arrow>حفظ المعاينة</Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>تراجع</Button>
          </div>
        </form>
      ) : (
        <Button variant="outline" onClick={() => setOpen(true)} className="mb-6">
          <Plus className="size-4" aria-hidden />
          معاينة جديدة
        </Button>
      )}

      {visits.length === 0 ? (
        <p className="text-sm text-muted-foreground">لا توجد زيارات مسجّلة بعد.</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {visits.map((v) => (
            <li key={v.id} className="rounded-card border border-border/70 bg-card p-5">
              <p className="text-xs text-muted-foreground">{formatShortDate(v.date)} · {v.clinicName}</p>
              <dl className="mt-3 grid gap-3 text-sm">
                {v.diagnosis && <Row label="التشخيص" value={v.diagnosis} />}
                {v.medicalNotes && <Row label="ملاحظات" value={v.medicalNotes} />}
                {v.treatmentPlan && <Row label="الخطة" value={v.treatmentPlan} />}
              </dl>
              {v.procedures.length > 0 && (
                <ul className="mt-4 border-t border-border pt-3 text-sm">
                  {v.procedures.map((pr) => (
                    <li key={pr.id} className="flex justify-between gap-3">
                      <span>
                        {pr.serviceName}
                        {pr.tooth && <span className="text-muted-foreground"> · السن {pr.tooth}</span>}
                        {pr.status === "planned" && <span className="text-accent"> · مخطّط</span>}
                      </span>
                      <span dir="ltr">{formatMoney(pr.cost)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}

function FinancePanel({ patientId, payments, onPaid }: { patientId: string; payments: Payment[]; onPaid: (p: Payment) => void }) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<Payment["method"]>("cash");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function pay(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    const result = await addPayment({ patientId, amount: Number(amount), method });
    setPending(false);
    if (result.ok) {
      onPaid(result.data);
      setAmount("");
    } else setError(result.error.message);
  }

  return (
    <div>
      <form onSubmit={pay} className="mb-6 flex flex-wrap items-end gap-3 rounded-card border border-border/70 bg-card p-5">
        <label className="text-sm">
          المبلغ ₪
          <input type="number" min={0} inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr" className={`${field} mt-1.5 w-32`} />
        </label>
        <label className="text-sm">
          الطريقة
          <select value={method} onChange={(e) => setMethod(e.target.value as Payment["method"])} className={`${field} mt-1.5 w-32`}>
            {Object.entries(METHOD).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <Button type="submit" pending={pending} arrow>تسجيل دفعة</Button>
        {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
      </form>

      {payments.length === 0 ? (
        <p className="text-sm text-muted-foreground">لا توجد دفعات بعد.</p>
      ) : (
        <ul className="divide-y divide-border rounded-card border border-border/70 bg-card text-sm">
          {payments.map((pay) => (
            <li key={pay.id} className="flex justify-between gap-3 px-5 py-3">
              <span>
                {formatShortDate(pay.paidAt)}
                <span className="block text-xs text-muted-foreground">{METHOD[pay.method]} · {pay.clinicName}</span>
              </span>
              <span className="font-medium" dir="ltr">{formatMoney(pay.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
