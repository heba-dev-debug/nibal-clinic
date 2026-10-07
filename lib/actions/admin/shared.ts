// Shared by the dashboard Server Actions (task 1.12). Server only, not an action file itself.
import "server-only";

import { ForbiddenError } from "@/lib/auth/staff";
import { APPOINTMENT_COLUMNS, toAdminAppointment } from "@/lib/queries/admin";
import type { AdminAppointment } from "@/lib/queries/types";
import { createClient } from "@/lib/supabase/server";
import type { ActionErrorCode, ActionResult } from "../types";

// What the doctor reads for each refusal.
const ADMIN_ERRORS: Partial<Record<ActionErrorCode, string>> = {
  forbidden: "ما عندك صلاحية لهذا. اطلبيها من الدكتورة نبال.",
  invalid_input: "تأكّدي من البيانات، أو حدّثي الصفحة: يمكن الموعد تغيّر.",
  invalid_phone: "اكتبي رقم الموبايل مع مقدّمة الدولة، مثلًا ‎+970 59…",
  slot_taken: "هذا الوقت محجوز لموعد ثاني. اختاري وقتًا آخر.",
};
const UNKNOWN = "صار خطأ غير متوقع. حاولي مرة ثانية.";

export function fail<T>(code: ActionErrorCode, message?: string): ActionResult<T> {
  return { ok: false, error: { code, message: message ?? ADMIN_ERRORS[code] ?? UNKNOWN } };
}

/** Runs an action body: a missing permission becomes "forbidden", anything unexpected becomes "unknown". */
export async function guarded<T>(what: string, body: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await body();
  } catch (e) {
    if (e instanceof ForbiddenError) return fail("forbidden");
    console.error(`${what} failed`, e);
    return fail("unknown");
  }
}

/** The answer of the appointment functions in the database: {"ok": true, …} or {"ok": false, "error": code}. */
export type DbAnswer = ({ ok: true } & Record<string, unknown>) | { ok: false; error: ActionErrorCode };

/** A fresh private link (D-33). Only its sha256 is stored, the same way book_appointment() stores it. */
export async function newToken(): Promise<{ token: string; hash: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return { token, hash };
}

/**
 * After a change the patient must hear about: mark it "not sent yet" (D-26) and give the appointment a new private
 * link for the message (D-33). The link in the newest message is the one that works; older links stop working.
 */
export async function afterChange(id: string, withLink = true): Promise<{ appointment: AdminAppointment; token: string | null }> {
  const supabase = await createClient();
  const link = withLink ? await newToken() : null;
  const { data, error } = await supabase
    .from("appointments")
    .update({ patient_notified_at: null, ...(link ? { access_token_hash: link.hash } : {}) })
    .eq("id", id)
    .select(APPOINTMENT_COLUMNS)
    .single();
  if (error || !data) throw new Error(`Couldn't read the appointment back: ${error?.message ?? "no row"}`);
  return { appointment: toAdminAppointment(data as never), token: link?.token ?? null };
}
