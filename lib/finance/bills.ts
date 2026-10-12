// This month's bills of the fixed costs (rent, salaries…). Server only. Used by the dashboard (the doctor's
// session, RLS: `finance`) and by the morning reminder (the secret key), so it takes the client it should use.
import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { hebronToday } from "@/lib/queries/time";
import type { Bill } from "@/lib/queries/types";

type Db = SupabaseClient<Database>;

/** "2026-10" → "2026-10-01". */
export const monthStart = (month: string) => `${month}-01`;

/** Makes the missing bills of a month from the active fixed costs. Running it twice changes nothing. */
export async function ensureMonthBills(db: Db, month: string): Promise<void> {
  const start = monthStart(month);
  const [{ data: costs, error: e1 }, { data: existing, error: e2 }] = await Promise.all([
    db.from("recurring_expenses").select("id, clinic_id, title, category, amount, due_day").eq("is_active", true),
    db.from("expense_bills").select("recurring_id").eq("month", start),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const have = new Set(existing.map((b) => b.recurring_id));
  const missing = costs.filter((c) => !have.has(c.id));
  if (!missing.length) return;
  const { error } = await db.from("expense_bills").upsert(
    missing.map((c) => ({
      recurring_id: c.id, clinic_id: c.clinic_id, month: start, title: c.title, category: c.category, amount: c.amount,
      due_date: `${month}-${String(c.due_day).padStart(2, "0")}`,
    })),
    { onConflict: "recurring_id,month", ignoreDuplicates: true },
  );
  if (error) throw error;
}

export async function listBills(db: Db, month: string, clinicIds: string[] | null): Promise<Bill[]> {
  await ensureMonthBills(db, month);
  let q = db.from("expense_bills").select("id, clinic_id, title, category, amount, due_date, expense_id, clinics (name)")
    .eq("month", monthStart(month)).order("due_date").order("title");
  if (clinicIds) q = q.in("clinic_id", clinicIds);
  const { data, error } = await q;
  if (error) throw error;
  const today = hebronToday();
  return data.map((b) => ({
    id: b.id, clinicId: b.clinic_id, clinicName: b.clinics?.name ?? "", title: b.title, category: b.category,
    amount: Number(b.amount), dueDate: b.due_date, expenseId: b.expense_id,
    state: b.expense_id ? "paid" : b.due_date < today ? "late" : "waiting",
  }));
}
