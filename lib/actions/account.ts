"use server";

// Patient Server Actions: accounts (4.1), "مواعيدي" (4.3), proposed time (3.8), private link (3.9).
import * as mocks from "@/lib/queries/mock-source";
import { createPublicClient } from "@/lib/supabase/public";
import type { ActionResult } from "./types";

const UNKNOWN = "صار خطأ غير متوقع. حاول مرة أخرى، أو تواصل مع العيادة عبر واتساب.";

export async function signIn(input: { login: string; password: string }): Promise<ActionResult<null>> {
  return mocks.signIn(input); // TODO(4.1)
}

export async function signUp(input: { name: string; phone: string; email: string; password: string }): Promise<ActionResult<null>> {
  return mocks.signUp(input); // TODO(4.1)
}

export async function requestPasswordReset(input: { login: string }): Promise<ActionResult<null>> {
  return mocks.requestPasswordReset(input); // TODO(4.1)
}

export async function cancelMyAppointment(id: string): Promise<ActionResult<{ id: string }>> {
  return mocks.cancelMyAppointment(id); // TODO(4.3): own appointment only, before cancel_before_hours
}

export async function respondToProposal(input: { token: string; accept: boolean }): Promise<ActionResult<{ state: "accepted" | "declined" }>> {
  const { data, error } = await createPublicClient().rpc("respond_to_proposal", { p_token: input.token, p_accept: input.accept });
  const answer = data as { ok: true; state: "accepted" | "declined" } | { ok: false; error: string } | null;
  if (error || !answer) {
    console.error("respond_to_proposal failed", error);
    return { ok: false, error: { code: "unknown", message: UNKNOWN } };
  }
  if (!answer.ok) {
    return { ok: false, error: { code: "proposal_expired", message: "انتهت مهلة الرد على هذا الوقت، أو تمّ الرد عليه من قبل. تواصل مع العيادة عبر واتساب لاختيار وقت جديد." } };
  }
  return { ok: true, data: { state: answer.state } };
}

export async function cancelByToken(token: string): Promise<ActionResult<{ token: string }>> {
  const { data, error } = await createPublicClient().rpc("cancel_by_token", { p_token: token });
  const answer = data as { ok: true } | { ok: false; error: "too_soon" | "invalid_input"; hours?: number } | null;
  if (error || !answer) {
    console.error("cancel_by_token failed", error);
    return { ok: false, error: { code: "unknown", message: UNKNOWN } };
  }
  if (!answer.ok) {
    const message = answer.error === "too_soon"
      ? `الإلغاء من الرابط متاح حتى ${answer.hours ?? 24} ساعة قبل الموعد. تواصل مع العيادة عبر واتساب لإلغائه.`
      : "لم يعد بالإمكان إلغاء هذا الموعد من الرابط. تواصل مع العيادة عبر واتساب.";
    return { ok: false, error: { code: answer.error, message } };
  }
  return { ok: true, data: { token } };
}
