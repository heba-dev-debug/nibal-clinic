"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "../Button";
import { formatMoney, formatShortDate } from "./admin-format";
import { addExpense } from "@/lib/mocks/admin"; // MOCK until A's lib/actions/admin/finance.ts
import type { Expense, FinanceSummary } from "@/lib/mocks/admin-types";
import type { Clinic } from "@/lib/mocks/types";

const CATEGORIES = ["إيجار", "مواد", "رواتب", "أجهزة وصيانة", "أخرى"];
const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

// Task 5.13 (R-5): income, expenses, net and what patients still owe, per clinic; and adding an expense.
export default function FinanceView({ summary, expenses: initial, clinics }: { summary: FinanceSummary; expenses: Expense[]; clinics: Clinic[] }) {
  const [expenses, setExpenses] = useState(initial);
  const [extra, setExtra] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ clinicId: clinics[0]?.id ?? "", category: CATEGORIES[0], amount: "", note: "" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function save(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    const result = await addExpense({ ...form, amount: Number(form.amount), note: form.note || undefined });
    setPending(false);
    if (result.ok) {
      setExpenses([result.data, ...expenses]);
      setExtra(extra + result.data.amount);
      setOpen(false);
      setForm({ ...form, amount: "", note: "" });
    } else setError(result.error.message);
  }

  const totalExpenses = summary.expenses + extra;
  const cards: [string, number, string?][] = [
    ["الإيرادات (المدفوع)", summary.revenue],
    ["المصاريف", totalExpenses],
    ["الصافي", summary.revenue - totalExpenses, summary.revenue - totalExpenses >= 0 ? "text-primary" : "text-destructive"],
    ["مستحق على المرضى", summary.due],
  ];

  return (
    <div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value, tone]) => (
          <div key={label} className="rounded-card border border-border/70 bg-card p-5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className={`mt-2 text-2xl font-medium ${tone ?? ""}`} dir="ltr">
              <span className="block text-start">{formatMoney(value)}</span>
            </dd>
          </div>
        ))}
      </dl>

      {summary.byClinic.length > 1 && (
        <section className="mt-8">
          <h2 className="mb-3 font-sans text-sm font-medium text-muted-foreground">حسب العيادة</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {summary.byClinic.map((c) => {
              const max = Math.max(...summary.byClinic.map((x) => Math.max(x.revenue, x.expenses)), 1);
              return (
                <li key={c.clinicId} className="rounded-card border border-border/70 bg-card p-5 text-sm">
                  <p className="mb-3 font-medium">{c.clinicName}</p>
                  {[
                    ["الإيرادات", c.revenue, "bg-primary"],
                    ["المصاريف", c.expenses, "bg-accent"],
                  ].map(([label, value, color]) => (
                    <div key={label as string} className="mb-2">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{label}</span>
                        <span dir="ltr">{formatMoney(value as number)}</span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-muted">
                        <div className={`h-full rounded-full ${color}`} style={{ width: `${((value as number) / max) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-sans text-sm font-medium text-muted-foreground">المصاريف</h2>
          {!open && (
            <Button variant="outline" onClick={() => setOpen(true)}>
              <Plus className="size-4" aria-hidden />
              مصروف جديد
            </Button>
          )}
        </div>

        {open && (
          <form onSubmit={save} className="mb-4 grid gap-3 rounded-card border border-primary/30 bg-card p-5 sm:grid-cols-4">
            <label className="text-xs">
              العيادة
              <select value={form.clinicId} onChange={(e) => setForm({ ...form, clinicId: e.target.value })} className={`${field} mt-1`}>
                {clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="text-xs">
              النوع
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`${field} mt-1`}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-xs">
              المبلغ ₪
              <input type="number" min={0} inputMode="decimal" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} dir="ltr" className={`${field} mt-1`} />
            </label>
            <label className="text-xs">
              ملاحظة
              <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={`${field} mt-1`} />
            </label>
            {error && <p role="alert" className="text-sm text-destructive sm:col-span-4">{error}</p>}
            <div className="flex gap-2 sm:col-span-4">
              <Button type="submit" pending={pending} arrow>حفظ</Button>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>تراجع</Button>
            </div>
          </form>
        )}

        {expenses.length === 0 ? (
          <p className="rounded-card border border-border/70 bg-card p-6 text-sm text-muted-foreground">لا توجد مصاريف هذا الشهر.</p>
        ) : (
          <ul className="divide-y divide-border rounded-card border border-border/70 bg-card text-sm">
            {expenses.map((x) => (
              <li key={x.id} className="flex justify-between gap-3 px-5 py-3">
                <span>
                  {x.category}
                  {x.note && <span className="text-muted-foreground"> · {x.note}</span>}
                  <span className="block text-xs text-muted-foreground">{formatShortDate(x.spentAt)} · {x.clinicName}</span>
                </span>
                <span className="font-medium" dir="ltr">{formatMoney(x.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
