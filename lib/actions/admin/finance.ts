"use server";

// Money at the clinic (tasks 5.8, 5.21; D-12). `finance` records and corrects; the owner deletes.
import { requirePermission } from "@/lib/auth/staff";
import type { Expense, Payment } from "@/lib/queries/types";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../types";
import { fail, guarded } from "./shared";

const METHODS: Payment["method"][] = ["cash", "card", "transfer", "other"];
const CATEGORIES = ["إيجار", "مواد", "رواتب", "أجهزة وصيانة", "أخرى"]; // same list as the expenses table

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

export async function addExpense(input: { clinicId: string; category: string; amount: number; note?: string }): Promise<ActionResult<Expense>> {
  return guarded("add_expense", async () => {
    await requirePermission("finance");
    if (!(input.amount > 0)) return fail("invalid_input", "اكتبي مبلغًا أكبر من صفر.");
    if (!CATEGORIES.includes(input.category)) return fail("invalid_input", "اختاري نوع المصروف.");

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("expenses")
      .insert({ clinic_id: input.clinicId, category: input.category, amount: input.amount, note: input.note?.trim() || null })
      .select("id, clinic_id, spent_at, category, amount, note, clinics (name)")
      .single();
    if (error) throw error;
    return {
      ok: true,
      data: {
        id: data.id, clinicId: data.clinic_id, clinicName: data.clinics?.name ?? "", spentAt: data.spent_at, category: data.category,
        amount: Number(data.amount), note: data.note,
      },
    };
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
