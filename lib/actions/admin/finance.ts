"use server";

// Money at the clinic (tasks 5.8, 5.21; D-12). `finance` records and corrects; the owner deletes.
import { requirePermission } from "@/lib/auth/staff";
import { EXPENSE_CATEGORIES, INCOME_CATEGORY, type Bill, type Expense, type Payment, type RecurringExpense } from "@/lib/queries/types";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../types";
import { fail, guarded } from "./shared";

const METHODS: Payment["method"][] = ["cash", "card", "transfer", "other"];
const CATEGORIES: readonly string[] = EXPENSE_CATEGORIES; // same list as the expenses table
const EXPENSE_COLUMNS = "id, clinic_id, spent_at, category, amount, note, kind, clinics (name)";

type ExpenseRow = {
  id: string; clinic_id: string; spent_at: string; category: string; amount: number | string; note: string | null; kind: string;
  clinics: { name: string } | null;
};
const toExpense = (e: ExpenseRow): Expense => ({
  id: e.id, clinicId: e.clinic_id, clinicName: e.clinics?.name ?? "", spentAt: e.spent_at, category: e.category,
  amount: Number(e.amount), note: e.note, kind: e.kind === "income" ? "income" : "expense",
});

/** A payment by a patient. Without a clinic, it goes to the clinic of their latest appointment. */
export async function addPayment(input: {
  patientId: string;
  amount: number;
  method: Payment["method"];
  note?: string;
  clinicId?: string;
}): Promise<ActionResult<Payment>> {
  return guarded("add_payment", async () => {
    const staff = await requirePermission("finance");
    if (!(input.amount > 0)) return fail("invalid_input", "اكتبي مبلغًا أكبر من صفر.");
    if (!METHODS.includes(input.method)) return fail("invalid_input");

    const supabase = await createClient();
    let clinicId: string | undefined = input.clinicId ?? staff.clinicIds[0];
    if (!clinicId) {
      const { data } = await supabase.from("appointments").select("clinic_id").eq("patient_id", input.patientId)
        .order("starts_at", { ascending: false }).limit(1).maybeSingle();
      clinicId = data?.clinic_id ?? (await supabase.from("clinics").select("id").order("sort").limit(1).single()).data?.id;
    }
    if (!clinicId) return fail("invalid_input");

    const { data, error } = await supabase
      .from("payments")
      .insert({ patient_id: input.patientId, clinic_id: clinicId, amount: input.amount, method: input.method, note: input.note?.trim() || null })
      .select("id, paid_at, amount, method, note, clinics (name)")
      .single();
    if (error) throw error;
    return {
      ok: true,
      data: { id: data.id, paidAt: data.paid_at, amount: Number(data.amount), method: data.method, clinicName: data.clinics?.name ?? "", note: data.note },
    };
  });
}

/** Money out (an expense) or, with kind "income", money in from outside the patients ("إلها"). */
export async function addExpense(input: {
  clinicId: string; category: string; amount: number; note?: string; kind?: "expense" | "income";
}): Promise<ActionResult<Expense>> {
  return guarded("add_expense", async () => {
    await requirePermission("finance");
    const kind = input.kind ?? "expense";
    const category = kind === "income" ? INCOME_CATEGORY : input.category;
    if (!(input.amount > 0)) return fail("invalid_input", "اكتبي مبلغًا أكبر من صفر.");
    if (kind === "expense" && !CATEGORIES.includes(category)) return fail("invalid_input", "اختاري نوع المصروف.");

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("expenses")
      .insert({ clinic_id: input.clinicId, category, amount: input.amount, note: input.note?.trim() || null, kind })
      .select(EXPENSE_COLUMNS)
      .single();
    if (error) throw error;
    return { ok: true, data: toExpense(data as ExpenseRow) };
  });
}

/** Fixes an amount, a type or a note. */
export async function updateExpense(input: { id: string; category: string; amount: number; note?: string }): Promise<ActionResult<Expense>> {
  return guarded("update_expense", async () => {
    await requirePermission("finance");
    if (!(input.amount > 0)) return fail("invalid_input", "اكتبي مبلغًا أكبر من صفر.");
    if (input.category !== INCOME_CATEGORY && !CATEGORIES.includes(input.category)) return fail("invalid_input", "اختاري نوع المصروف.");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("expenses")
      .update({ category: input.category, amount: input.amount, note: input.note?.trim() || null })
      .eq("id", input.id)
      .select(EXPENSE_COLUMNS)
      .single();
    if (error) throw error;
    return { ok: true, data: toExpense(data as ExpenseRow) };
  });
}

/** Only the owner removes a money record (D-27). */
export async function deleteExpense(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("delete_expense", async () => {
    await requirePermission("owner");
    const supabase = await createClient();
    const { error, count } = await supabase.from("expenses").delete({ count: "exact" }).eq("id", id);
    if (error) throw error;
    return count ? { ok: true, data: { id } } : fail("invalid_input");
  });
}

// ---------- monthly bills: the fixed costs (finance, second round) ----------

/** Adds a fixed monthly cost (no id) or changes one. Its bill shows from the month it's added. */
export async function saveRecurringExpense(input: {
  id?: string; clinicId: string; title: string; category: string; amount: number; dueDay: number;
}): Promise<ActionResult<RecurringExpense>> {
  return guarded("save_recurring_expense", async () => {
    await requirePermission("finance");
    const title = input.title.trim();
    if (title.length < 2) return fail("invalid_input", "اكتبي اسم المصروف، مثلًا «إيجار عيادة المغيّر».");
    if (!(input.amount > 0)) return fail("invalid_input", "اكتبي مبلغًا أكبر من صفر.");
    if (!CATEGORIES.includes(input.category)) return fail("invalid_input", "اختاري نوع المصروف.");
    if (!Number.isInteger(input.dueDay) || input.dueDay < 1 || input.dueDay > 28) return fail("invalid_input", "يوم الدفع بين 1 و 28.");
    const supabase = await createClient();
    const row = { clinic_id: input.clinicId, title, category: input.category, amount: input.amount, due_day: input.dueDay, is_active: true };
    const columns = "id, clinic_id, title, category, amount, due_day, is_active, clinics (name)";
    const { data, error } = input.id
      ? await supabase.from("recurring_expenses").update(row).eq("id", input.id).select(columns).single()
      : await supabase.from("recurring_expenses").insert(row).select(columns).single();
    if (error) throw error;
    return {
      ok: true,
      data: {
        id: data.id, clinicId: data.clinic_id, clinicName: data.clinics?.name ?? "", title: data.title, category: data.category,
        amount: Number(data.amount), dueDay: data.due_day, active: data.is_active,
      },
    };
  });
}

/** Stops a fixed cost: no more bills from next month. This month's bill and the past stay. */
export async function stopRecurringExpense(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("stop_recurring_expense", async () => {
    await requirePermission("finance");
    const supabase = await createClient();
    const { error, count } = await supabase.from("recurring_expenses").update({ is_active: false }, { count: "exact" }).eq("id", id);
    if (error) throw error;
    return count ? { ok: true, data: { id } } : fail("invalid_input");
  });
}

/** "دفعت": records the expense (with today's date) and marks the bill paid. The amount can be changed first. */
export async function payBill(input: { id: string; amount?: number }): Promise<ActionResult<Bill>> {
  return guarded("pay_bill", async () => {
    await requirePermission("finance");
    const supabase = await createClient();
    const { data: bill, error } = await supabase.from("expense_bills")
      .select("id, clinic_id, title, category, amount, due_date, expense_id, clinics (name)").eq("id", input.id).single();
    if (error) throw error;
    if (bill.expense_id) return fail("invalid_input", "هذا المصروف مدفوع من قبل.");
    const amount = input.amount ?? Number(bill.amount);
    if (!(amount > 0)) return fail("invalid_input", "اكتبي مبلغًا أكبر من صفر.");

    const { data: expense, error: e1 } = await supabase.from("expenses")
      .insert({ clinic_id: bill.clinic_id, category: bill.category, amount, note: bill.title, kind: "expense" }).select("id").single();
    if (e1) throw e1;
    const { error: e2 } = await supabase.from("expense_bills").update({ expense_id: expense.id, amount }).eq("id", bill.id);
    if (e2) {
      await supabase.from("expenses").delete().eq("id", expense.id); // don't leave an expense without its bill
      throw e2;
    }
    return {
      ok: true,
      data: {
        id: bill.id, clinicId: bill.clinic_id, clinicName: bill.clinics?.name ?? "", title: bill.title, category: bill.category,
        amount, dueDate: bill.due_date, state: "paid", expenseId: expense.id,
      },
    };
  });
}

/** Undo "دفعت" (pressed by mistake): removes that expense, the bill waits again. Deleting money is the owner's. */
export async function unpayBill(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("unpay_bill", async () => {
    await requirePermission("owner");
    const supabase = await createClient();
    const { data: bill, error } = await supabase.from("expense_bills").select("expense_id").eq("id", id).single();
    if (error) throw error;
    if (bill.expense_id) {
      const { error: e } = await supabase.from("expenses").delete().eq("id", bill.expense_id); // the bill's link clears itself
      if (e) throw e;
    }
    return { ok: true, data: { id } };
  });
}

/** The WhatsApp reminder about a debt was sent: shown on the list so she doesn't send it again tomorrow. */
export async function markDebtReminded(patientId: string): Promise<ActionResult<{ id: string }>> {
  return guarded("mark_debt_reminded", async () => {
    await requirePermission("finance");
    const supabase = await createClient();
    const { error } = await supabase.rpc("mark_debt_reminded", { p_patient_id: patientId });
    if (error) throw error;
    return { ok: true, data: { id: patientId } };
  });
}

