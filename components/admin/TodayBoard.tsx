"use client";

import { useState } from "react";
import Link from "next/link";
import { Phone, Undo2 } from "lucide-react";
import { Button } from "../Button";
import StatusBadge from "../account/StatusBadge";
import { formatClock, formatPhone } from "./admin-format";
// MOCK until A's getToday / setStatus / completeWithPayment (#93)
import { useAdminActions } from "./AdminActions";
import type { AdminAppointment, Payment } from "@/lib/mocks/admin-types";

// Task 5.18 "يومي": today's patients in order. The next one is on top; one tap for "وصل", one for "خلص",
// and finishing asks right away how much was paid, so the money is recorded without opening the file.
export default function TodayBoard({ appointments, patientHref, showClinic }: { appointments: AdminAppointment[]; patientHref: string; showClinic: boolean }) {
  const { setStatus, completeWithPayment } = useAdminActions();
  const [list, setList] = useState(appointments);
  const [paying, setPaying] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<Payment["method"]>("cash");
  const [undo, setUndo] = useState<{ id: string; prev: AdminAppointment["status"]; label: string } | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  const next = list.find((a) => a.status === "arrived") ?? list.find((a) => a.status === "confirmed");

  function patch(id: string, status: AdminAppointment["status"]) {
    setList((l) => l.map((a) => (a.id === id ? { ...a, status } : a)));
  }

  async function arrive(a: AdminAppointment) {
    patch(a.id, "arrived");
    setUndo({ id: a.id, prev: a.status, label: `${a.patient.name}: وصل` });
    await setStatus(a.id, "arrived");
  }

  async function finish(a: AdminAppointment, paid: boolean) {
    setPending(a.id);
    const result = await completeWithPayment(a.id, paid ? { amount: Number(amount) || 0, method } : null);
    setPending(null);
    if (result.ok) {
      patch(a.id, "completed");
      setUndo({ id: a.id, prev: a.status, label: `${a.patient.name}: خلص${paid && amount ? ` ودفع ${amount} ₪` : ""}` });
      setPaying(null);
      setAmount("");
    }
  }

  if (list.length === 0) {
    return <p className="rounded-card border border-border/70 bg-card p-6 text-sm text-muted-foreground">لا توجد مواعيد اليوم.</p>;
  }

  return (
    <div>
      {undo && (
        <p role="status" className="mb-3 flex items-center justify-between gap-3 rounded-field bg-secondary px-4 py-2.5 text-sm">
          {undo.label}
          <button type="button" onClick={() => { patch(undo.id, undo.prev); setUndo(null); }} className="inline-flex items-center gap-1 text-primary">
            <Undo2 className="size-4" aria-hidden />
            تراجع
          </button>
        </p>
      )}
      <ul className="divide-y divide-border rounded-card border border-border/70 bg-card">
        {list.map((a) => (
          <li key={a.id} className={`px-5 py-4 ${next?.id === a.id ? "bg-secondary/60" : ""} ${a.status === "completed" ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="w-16 shrink-0 text-sm font-medium">{formatClock(a.startsAt)}</span>
              <span className="min-w-0 flex-1">
                <Link href={patientHref.replace("{id}", a.patient.id)} className="block truncate text-[15px] hover:text-primary hover:underline">
                  {a.patient.name}
                  {next?.id === a.id && <span className="ms-2 rounded-full bg-primary px-2 py-0.5 text-[10px] text-primary-foreground">التالي</span>}
                </Link>
                <span className="block truncate text-xs text-muted-foreground">
                  {a.serviceName}
                  {showClinic && ` · ${a.clinicName.replace("عيادة ", "")}`}
                </span>
              </span>
              {a.status === "confirmed" && <Button className="h-9 px-4" onClick={() => arrive(a)}>وصل</Button>}
              {a.status === "arrived" && paying !== a.id && <Button className="h-9 px-4" onClick={() => setPaying(a.id)}>خلص</Button>}
              {!["confirmed", "arrived"].includes(a.status) && <StatusBadge status={a.status} />}
              <a href={`tel:${a.patient.phone}`} aria-label={`اتصل ${formatPhone(a.patient.phone)}`} className="text-muted-foreground hover:text-primary">
                <Phone className="size-4" strokeWidth={1.5} aria-hidden />
              </a>
            </div>
            {paying === a.id && (
              <div className="mt-3 flex flex-wrap items-end gap-2 rounded-field bg-muted/70 p-3">
                <label className="text-xs">
                  كم دفع؟ ₪
                  <input autoFocus type="number" min={0} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr" className="mt-1 h-10 w-28 rounded-field border border-border bg-card px-3 text-sm focus:border-primary focus:outline-none" />
                </label>
                <div role="radiogroup" aria-label="الطريقة" className="inline-flex rounded-full border border-border bg-card p-1 text-xs">
                  {(["cash", "card"] as const).map((m) => (
                    <button key={m} type="button" role="radio" aria-checked={method === m} onClick={() => setMethod(m)} className="rounded-full px-3 py-1.5 aria-checked:bg-primary aria-checked:text-primary-foreground">
                      {m === "cash" ? "نقدًا" : "بطاقة"}
                    </button>
                  ))}
                </div>
                <Button className="h-10 px-4" pending={pending === a.id} onClick={() => finish(a, true)}>حفظ</Button>
                <button type="button" onClick={() => finish(a, false)} className="h-10 px-2 text-xs text-muted-foreground hover:text-foreground">ما دفع هلق</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
