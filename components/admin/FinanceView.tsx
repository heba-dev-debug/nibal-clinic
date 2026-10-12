"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "../Button";
import { formatMoney, formatShortDate } from "./admin-format";
import { useAdminActions } from "./AdminActions";
import { EXPENSE_CATEGORIES, INCOME_CATEGORY, type Clinic, type Expense, type FinanceSummary } from "@/lib/queries/types";

const field = "h-11 w-full rounded-field border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none";

type Kind = "expense" | "income";

// Tasks 5.13 (R-5), and the second round: income, expenses, net and what patients still owe, per clinic; the month's
// money in and out, as "عليها" (an expense) or "إلها" (money in from outside the patients), each one editable.
export default function FinanceView({ summary, expenses: initial, clinics, monthLabel }: {
  summary: FinanceSummary; expenses: Expense[]; clinics: Clinic[]; monthLabel?: string;
}) {
  const { addExpense, updateExpense, deleteExpense } = useAdminActions();
  const [expenses, setExpenses] = useState(initial);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ kind: "expense" as Kind, clinicId: clinics[0]?.id ?? "", category: EXPENSE_CATEGORIES[0] as string, amount: "", note: "" });
  const [editing, setEditing] = useState<{ id: string; category: string; amount: string; note: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  // what changed on this page since it loaded, so the cards follow without a reload
  const sum = (list: Expense[], kind: Kind) => list.filter((x) => (x.kind ?? "expense") === kind).reduce((s, x) => s + x.amount, 0);
  const extraOut = sum(expenses, "expense") - sum(initial, "expense");
  const extraIn = sum(expenses, "income") - sum(initial, "income");
  const revenue = summary.revenue + extraIn;
  const spent = summary.expenses + extraOut;

  async function save(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    const result = await addExpense({ ...form, amount: Number(form.amount), note: form.note || undefined });
    setPending(false);
    if (!result.ok) return setError(result.error.message);
    setExpenses([{ ...result.data, kind: form.kind }, ...expenses]);
    setOpen(false);
    setForm({ ...form, amount: "", note: "" });
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setPending(true);
    setError("");
    const result = await updateExpense({ ...editing, amount: Number(editing.amount), note: editing.note || undefined });
    setPending(false);
    if (!result.ok) return setError(result.error.message);
    setExpenses(expenses.map((x) => (x.id === editing.id ? { ...x, category: editing.category, amount: Number(editing.amount), note: editing.note || null } : x)));
    setEditing(null);
  }

  async function remove(id: string) {
    setError("");
    const result = await deleteExpense(id);
    if (!result.ok) return setError(result.error.message);
    setExpenses(expenses.filter((x) => x.id !== id));
    setConfirmDelete(null);
  }

  const cards: [string, number, string?][] = [
    ["الإيرادات", revenue],
    ["المصاريف", spent],
    ["الصافي", revenue - spent, revenue - spent >= 0 ? "text-primary" : "text-destructive"],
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
          <h2 className="font-sans text-sm font-medium text-muted-foreground">المصاريف والدخل الآخر{monthLabel ? ` · ${monthLabel}` : ""}</h2>
          {!open && (
            <Button variant="outline" onClick={() => setOpen(true)}>
              <Plus className="size-4" aria-hidden />
              إضافة
            </Button>
          )}
        </div>
        {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}

        {open && (
          <form onSubmit={save} className="mb-4 grid gap-3 rounded-card border border-primary/30 bg-card p-5 sm:grid-cols-4">
            <fieldset className="flex gap-2 text-sm sm:col-span-4">
              <legend className="sr-only">النوع</legend>
              {([["expense", "مصروف (عليها)"], ["income", "دخل آخر (إلها)"]] as [Kind, string][]).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={form.kind === k}
                  onClick={() => setForm({ ...form, kind: k, category: k === "income" ? INCOME_CATEGORY : EXPENSE_CATEGORIES[0] })}
                  className="rounded-full border border-border px-4 py-2 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {label}
                </button>
              ))}
            </fieldset>
            <label className="text-xs">
              العيادة
              <select value={form.clinicId} onChange={(e) => setForm({ ...form, clinicId: e.target.value })} className={`${field} mt-1`}>
                {clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            {form.kind === "expense" ? (
              <label className="text-xs">
                النوع
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`${field} mt-1`}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
            ) : (
              <p className="self-end pb-3 text-xs text-muted-foreground">مثلًا: مبلغ رجع من مختبر أو مورّد. دفعات المرضى بتنسجّل من ملف المريض.</p>
            )}
            <label className="text-xs">
              المبلغ ₪
              <input type="number" min={0} inputMode="decimal" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} dir="ltr" className={`${field} mt-1`} />
            </label>
            <label className="text-xs">
              ملاحظة
              <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={`${field} mt-1`} />
            </label>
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
            {expenses.map((x) => {
              const income = x.kind === "income";
              if (editing?.id === x.id) {
                return (
                  <li key={x.id} className="px-5 py-3">
                    <form onSubmit={saveEdit} className="grid gap-2 sm:grid-cols-4">
                      {income ? (
                        <span className="self-center text-xs text-muted-foreground">{INCOME_CATEGORY}</span>
                      ) : (
                        <select aria-label="النوع" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className={field}>
                          {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                        </select>
                      )}
                      <input aria-label="المبلغ" type="number" min={0} value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} dir="ltr" className={field} />
                      <input aria-label="ملاحظة" value={editing.note} onChange={(e) => setEditing({ ...editing, note: e.target.value })} placeholder="ملاحظة" className={field} />
                      <div className="flex gap-2">
                        <Button type="submit" pending={pending}>حفظ</Button>
                        <Button type="button" variant="outline" onClick={() => setEditing(null)}>تراجع</Button>
                      </div>
                    </form>
                  </li>
                );
              }
              return (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    {x.category}
                    {x.note && <span className="text-muted-foreground"> · {x.note}</span>}
                    <span className="block text-xs text-muted-foreground">{formatShortDate(x.spentAt)} · {x.clinicName}</span>
                  </span>
                  <span className={`font-medium ${income ? "text-primary" : ""}`} dir="ltr">{income ? "+" : "−"}{formatMoney(x.amount)}</span>
                  <span className="flex items-center gap-1">
                    <button type="button" aria-label="تعديل" title="تعديل" onClick={() => setEditing({ id: x.id, category: x.category, amount: String(x.amount), note: x.note ?? "" })} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                      <Pencil className="size-3.5" aria-hidden />
                    </button>
                    {confirmDelete === x.id ? (
                      <button type="button" onClick={() => remove(x.id)} className="text-xs font-medium text-destructive">احذف؟</button>
                    ) : (
                      <button type="button" aria-label="حذف" title="حذف" onClick={() => setConfirmDelete(x.id)} className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive">
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
