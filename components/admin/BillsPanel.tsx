"use client";

import { useState, type FormEvent } from "react";
import { CalendarClock, Check, Plus, Undo2 } from "lucide-react";
import { Button } from "../Button";
import { formatMoney } from "./admin-format";
import { useAdminActions } from "./AdminActions";
import { EXPENSE_CATEGORIES, type Bill, type Clinic, type RecurringExpense } from "@/lib/queries/types";
import { ltrDate } from "@/lib/ltr-date";

const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

const STATE = {
  waiting: { label: "بانتظار الدفع", tone: "bg-muted text-muted-foreground" },
  late: { label: "متأخر", tone: "bg-destructive/10 text-destructive" },
  paid: { label: "مدفوع", tone: "bg-secondary text-primary" },
} as const;

const day = (date: string) =>
  ltrDate(new Intl.DateTimeFormat("ar-PS-u-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)));

// The month's fixed costs (rent, salaries…): each one waiting, late (red) or paid (struck through). "دفعت" records
// the expense, so the month's totals stay right. Below: the list of fixed costs, added once, back every month.
export default function BillsPanel({ bills: initial, recurring: initialRecurring, clinics }: {
  bills: Bill[]; recurring: RecurringExpense[]; clinics: Clinic[];
}) {
  const { payBill, unpayBill } = useAdminActions();
  const [bills, setBills] = useState(initial);
  const [paying, setPaying] = useState<{ id: string; amount: string } | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [manage, setManage] = useState(initial.length === 0);
  const waiting = bills.filter((b) => b.state !== "paid");

  async function pay(e: FormEvent) {
    e.preventDefault();
    if (!paying) return;
    setPending(paying.id);
    setError("");
    const result = await payBill({ id: paying.id, amount: Number(paying.amount) });
    setPending(null);
    if (!result.ok) return setError(result.error.message);
    setBills((prev) => prev.map((b) => (b.id === paying.id ? { ...b, state: "paid", amount: result.data.amount, expenseId: result.data.expenseId } : b)));
    setPaying(null);
  }

  async function undo(b: Bill) {
    setPending(b.id);
    setError("");
    const result = await unpayBill(b.id);
    setPending(null);
    if (!result.ok) return setError(result.error.message);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hebron" }).format(new Date());
    setBills((prev) => prev.map((x) => (x.id === b.id ? { ...x, state: x.dueDate < today ? "late" : "waiting", expenseId: null } : x)));
  }

  return (
    <section className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-sans text-sm font-medium text-muted-foreground">
          <CalendarClock className="size-4" strokeWidth={1.5} aria-hidden />
          المصاريف الثابتة لهالشهر
          {waiting.length > 0 && <span className="rounded-full bg-accent px-2 text-[11px] leading-5 text-primary-foreground">{waiting.length}</span>}
        </h2>
        <button type="button" onClick={() => setManage((v) => !v)} className="text-xs text-primary hover:underline">
          {manage ? "إخفاء القائمة" : "المصاريف الثابتة (إضافة وتعديل)"}
        </button>
      </div>
      {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}

      {bills.length === 0 ? (
        <p className="rounded-card border border-border/70 bg-card p-5 text-sm text-muted-foreground">
          ما في مصاريف ثابتة بعد. ضيفي الإيجار والرواتب والفواتير مرة وحدة، وبيرجعوا يطلعوا هون كل شهر.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-card border border-border/70 bg-card text-sm">
          {bills.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
              <span className={`min-w-0 flex-1 ${b.state === "paid" ? "text-muted-foreground line-through decoration-1" : ""}`}>
                {b.title}
                <span className="block text-xs text-muted-foreground no-underline">
                  {b.clinicName.replace("عيادة ", "")} · يستحق {day(b.dueDate)}
                </span>
              </span>
              <span className={`rounded-full px-2.5 py-1 text-xs ${STATE[b.state].tone}`}>{STATE[b.state].label}</span>
              <span className={`w-20 text-end font-medium ${b.state === "paid" ? "text-muted-foreground" : ""}`} dir="ltr">{formatMoney(b.amount)}</span>
              {b.state === "paid" ? (
                <button type="button" disabled={pending === b.id} onClick={() => undo(b)} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50" title="انكبست بالغلط؟">
                  <Undo2 className="size-3.5" aria-hidden />
                  تراجع
                </button>
              ) : paying?.id === b.id ? (
                <form onSubmit={pay} className="flex w-full items-end gap-2 sm:w-auto">
                  <label className="text-xs">
                    المبلغ المدفوع ₪
                    <input type="number" min={0} inputMode="decimal" autoFocus value={paying.amount} onChange={(e) => setPaying({ ...paying, amount: e.target.value })} dir="ltr" className={`${field} mt-1 w-28`} />
                  </label>
                  <Button type="submit" pending={pending === b.id}>تأكيد</Button>
                  <Button type="button" variant="outline" onClick={() => setPaying(null)}>تراجع</Button>
                </form>
              ) : (
                <Button variant="outline" className="h-9 px-4" onClick={() => setPaying({ id: b.id, amount: String(b.amount) })}>
                  <Check className="size-3.5" aria-hidden />
                  دفعت
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {manage && <RecurringList initial={initialRecurring} clinics={clinics} />}
    </section>
  );
}

function RecurringList({ initial, clinics }: { initial: RecurringExpense[]; clinics: Clinic[] }) {
  const { saveRecurringExpense, stopRecurringExpense } = useAdminActions();
  const [items, setItems] = useState(initial);
  const [form, setForm] = useState({ clinicId: clinics[0]?.id ?? "", title: "", category: "إيجار", amount: "", dueDay: "1" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function add(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    const result = await saveRecurringExpense({ ...form, amount: Number(form.amount), dueDay: Number(form.dueDay) });
    setPending(false);
    if (!result.ok) return setError(result.error.message);
    setItems((prev) => [...prev, { ...result.data, clinicName: clinics.find((c) => c.id === result.data.clinicId)?.name ?? "" }]);
    setForm({ ...form, title: "", amount: "" });
  }

  async function stop(id: string) {
    const result = await stopRecurringExpense(id);
    if (result.ok) setItems((prev) => prev.map((x) => (x.id === id ? { ...x, active: false } : x)));
    else setError(result.error.message);
  }

  return (
    <div className="mt-4 rounded-card border border-border/70 bg-card p-5 text-sm">
      <p className="mb-3 text-xs text-muted-foreground">بتنضاف مرة وحدة، وبتطلع كل شهر بقائمة «المصاريف الثابتة» لحد ما توقفيها. تعديل المبلغ لشهر واحد بيصير وقت «دفعت».</p>
      {items.length > 0 && (
        <ul className="mb-4 divide-y divide-border">
          {items.map((r) => (
            <li key={r.id} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${r.active ? "" : "opacity-50"}`}>
              <span>
                {r.title} <span className="text-xs text-muted-foreground">· {r.clinicName.replace("عيادة ", "")} · كل شهر يوم {r.dueDay}{r.active ? "" : " · متوقف"}</span>
              </span>
              <span className="flex items-center gap-3">
                <span dir="ltr">{formatMoney(r.amount)}</span>
                {r.active && <button type="button" onClick={() => stop(r.id)} className="text-xs text-muted-foreground hover:text-destructive">إيقاف</button>}
              </span>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-6">
        <label className="text-xs sm:col-span-2">
          الاسم
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="إيجار عيادة المغيّر" className={`${field} mt-1`} />
        </label>
        <label className="text-xs">
          العيادة
          <select value={form.clinicId} onChange={(e) => setForm({ ...form, clinicId: e.target.value })} className={`${field} mt-1`}>
            {clinics.map((c) => <option key={c.id} value={c.id}>{c.name.replace("عيادة ", "")}</option>)}
          </select>
        </label>
        <label className="text-xs">
          النوع
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`${field} mt-1`}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-xs">
          المبلغ ₪
          <input type="number" min={0} inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} dir="ltr" className={`${field} mt-1`} />
        </label>
        <label className="text-xs">
          يوم الدفع
          <input type="number" min={1} max={28} value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value })} dir="ltr" className={`${field} mt-1`} />
        </label>
        {error && <p role="alert" className="text-sm text-destructive sm:col-span-6">{error}</p>}
        <div className="sm:col-span-6">
          <Button type="submit" variant="outline" pending={pending}>
            <Plus className="size-4" aria-hidden />
            إضافة مصروف ثابت
          </Button>
        </div>
      </form>
    </div>
  );
}
