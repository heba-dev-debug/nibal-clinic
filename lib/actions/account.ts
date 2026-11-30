"use server";

// Patient Server Actions: accounts (4.1), "مواعيدي" (4.3), proposed time (3.8), private link (3.9).
import { headers } from "next/headers";
import { isEmail, isInternalEmail, loginEmails, phoneEmail } from "@/lib/auth/login";
import { DEMO_LOCKED, DEMO_MODE } from "@/lib/demo";
import { notifyPatientReply, type PatientReply } from "@/lib/notify/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import type { ActionErrorCode, ActionResult } from "./types";

const UNKNOWN = "صار خطأ غير متوقع. حاول مرة أخرى، أو تواصل مع العيادة عبر واتساب.";

// The doctor hears of the patient's answer on her phone. Awaited, at most 3 s (on Cloudflare, work left after the
// reply can be cut off); never throws.
const tellDoctor = (by: { id: string } | { token: string }, reply: PatientReply) =>
  Promise.race([notifyPatientReply(by, reply), new Promise((resolve) => setTimeout(resolve, 3000))]);
const TOO_MANY = "محاولات كثيرة. انتظر دقائق وحاول مرة أخرى.";
const WEAK = "اختر كلمة سر أقوى: 8 أحرف على الأقل، فيها أرقام وحروف.";
const PHONE_TAKEN = "هذا الرقم عنده حساب. سجّل الدخول، أو اختر \"نسيت كلمة السر؟\".";
const NO_EMAIL = "لا يوجد بريد إلكتروني لهذا الحساب. تواصل مع العيادة عبر واتساب لتغيير كلمة السر.";

function fail(code: ActionErrorCode, message: string): { ok: false; error: { code: ActionErrorCode; message: string } } {
  return { ok: false, error: { code, message } };
}

/** This site's address as the browser sees it (localhost in dev, the domain in production), for the email link. */
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const local = host.startsWith("localhost") || host.startsWith("127.");
  return `${h.get("x-forwarded-proto") ?? (local ? "http" : "https")}://${host}`;
}

/** Phone or email + password (D-35). The same answer for a wrong password and an unknown account. */
export async function signIn(input: { login: string; password: string }): Promise<ActionResult<null>> {
  const supabase = await createClient();
  for (const email of await loginEmails(input.login)) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: input.password });
    if (!error) return { ok: true, data: null };
    if (error.code !== "invalid_credentials") {
      console.error("signIn failed", error);
      return error.status === 429 ? fail("rate_limited", TOO_MANY) : fail("unknown", UNKNOWN);
    }
  }
  return fail("wrong_credentials", "رقم الموبايل أو البريد الإلكتروني أو كلمة السر غير صحيحة.");
}

/**
 * A new patient account (D-35), made on the server with the secret key, so no confirmation email or SMS is needed.
 * A number that already has a patient row (booked before) is not linked to the account: anyone could type it (D-33 ⏳).
 */
export async function signUp(input: { name: string; phone: string; email: string; password: string }): Promise<ActionResult<null>> {
  const name = input.name.trim();
  const phone = input.phone.replace(/[\s-]/g, "");
  const email = input.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 120) return fail("invalid_input", "اكتب اسمك (حرفان على الأقل).");
  if (!/^\+[0-9]{8,15}$/.test(phone)) return fail("invalid_phone", "اكتب رقم موبايل صحيح، مثل 0591234567.");
  if (email && (!/^\S+@\S+\.\S+$/.test(email) || isInternalEmail(email))) return fail("invalid_input", "البريد الإلكتروني غير صحيح.");
  if (input.password.length < 8) return fail("invalid_input", "كلمة السر 8 أحرف على الأقل.");

  const admin = createAdminClient();
  const { data: patient } = await admin.from("patients").select("id, user_id").eq("phone", phone).maybeSingle();
  if (patient?.user_id) return fail("phone_taken", PHONE_TAKEN);

  const { data: created, error } = await admin.auth.admin.createUser({
    email: email || phoneEmail(phone),
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: name, phone },
  });
  if (error?.code === "email_exists") return fail("phone_taken", email ? "هذا البريد الإلكتروني عنده حساب. سجّل الدخول." : PHONE_TAKEN);
  if (error?.code === "weak_password") return fail("invalid_input", WEAK);
  if (error || !created.user) {
    console.error("signUp failed", error);
    return fail("unknown", UNKNOWN);
  }

  if (!patient) {
    const added = await admin.from("patients").insert({ full_name: name, phone, user_id: created.user.id });
    if (added.error) {
      // an account without its patient row is no use: undo it, so the same number can try again
      await admin.auth.admin.deleteUser(created.user.id);
      console.error("signUp: couldn't add the patient", added.error);
      return fail("unknown", UNKNOWN);
    }
  }

  const supabase = await createClient();
  const signedIn = await supabase.auth.signInWithPassword({ email: created.user.email!, password: input.password });
  if (signedIn.error) console.error("signUp: couldn't sign in right after", signedIn.error);
  return { ok: true, data: null };
}

export async function signOut(): Promise<ActionResult<null>> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) console.error("signOut failed", error);
  return { ok: true, data: null };
}

/**
 * The "new password" link, by email. An account made with a phone only has no email to send it to, so the patient
 * asks the clinic on WhatsApp. For an email, it never says whether that email has an account.
 */
export async function requestPasswordReset(input: { login: string }): Promise<ActionResult<null>> {
  if (DEMO_MODE) return fail("forbidden", DEMO_LOCKED);
  const email = (await loginEmails(input.login)).find((e) => !isInternalEmail(e));
  if (!email) return fail("invalid_input", isEmail(input.login) ? "البريد الإلكتروني غير صحيح." : NO_EMAIL);

  const supabase = await createClient();
  const redirectTo = `${await siteOrigin()}/auth/callback?next=/account/new-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) {
    console.error("requestPasswordReset failed", error);
    return error.status === 429 ? fail("rate_limited", TOO_MANY) : fail("unknown", UNKNOWN);
  }
  return { ok: true, data: null };
}

/** The new password, once the patient opened the link in the email (/auth/callback signed them in). */
export async function updatePassword(input: { password: string }): Promise<ActionResult<null>> {
  if (DEMO_MODE) return fail("forbidden", DEMO_LOCKED);
  if (input.password.length < 8) return fail("invalid_input", "كلمة السر 8 أحرف على الأقل.");
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return fail("forbidden", "انتهت صلاحية الرابط. اطلب رابطًا جديدًا من \"نسيت كلمة السر؟\".");
  const { error } = await supabase.auth.updateUser({ password: input.password });
  if (error?.code === "same_password") return fail("invalid_input", "هذه كلمة السر القديمة نفسها. اختر كلمة سر جديدة.");
  if (error?.code === "weak_password") return fail("invalid_input", WEAK);
  if (error) {
    console.error("updatePassword failed", error);
    return fail("unknown", UNKNOWN);
  }
  return { ok: true, data: null };
}

/**
 * A new email for the signed-in account (the doctor from "حسابي" in the dashboard, task 5.1). Supabase sends a
 * confirmation link to the new address (and, with Secure Email Change on, to the old one too); the email changes
 * only after that. `back` is where the link lands afterwards.
 */
export async function changeEmail(input: { email: string; back: "/admin/account" | "/account" }): Promise<ActionResult<{ email: string }>> {
  if (DEMO_MODE) return fail("forbidden", DEMO_LOCKED);
  const email = input.email.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email) || isInternalEmail(email)) return fail("invalid_input", "البريد الإلكتروني غير صحيح.");
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return fail("forbidden", "انتهت الجلسة. سجّل الدخول من جديد.");
  if (claims.claims.email === email) return fail("invalid_input", "هذا هو بريدك الحالي.");
  const back = input.back === "/admin/account" ? "/admin/account" : "/account";
  const emailRedirectTo = `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(`${back}?email=changed`)}`;
  const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo });
  if (error?.code === "email_exists") return fail("phone_taken", "هذا البريد مستعمل لحساب ثاني.");
  if (error?.status === 429) return fail("rate_limited", TOO_MANY);
  if (error) {
    console.error("changeEmail failed", error);
    return fail("unknown", UNKNOWN);
  }
  return { ok: true, data: { email } };
}

/** "مواعيدي": the signed-in patient cancels their own upcoming appointment (4.3), the same rule as the link. */
export async function cancelMyAppointment(id: string): Promise<ActionResult<{ id: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_my_appointment", { p_id: id });
  const answer = data as { ok: true } | { ok: false; error: "too_soon" | "invalid_input"; hours?: number } | null;
  if (error || !answer) {
    console.error("cancel_my_appointment failed", error);
    return fail("unknown", UNKNOWN);
  }
  if (!answer.ok) {
    return fail(answer.error, answer.error === "too_soon"
      ? `الإلغاء من الموقع متاح حتى ${answer.hours ?? 24} ساعة قبل الموعد. تواصل مع العيادة عبر واتساب لإلغائه.`
      : "لم يعد بالإمكان إلغاء هذا الموعد. حدّث الصفحة، أو تواصل مع العيادة عبر واتساب.");
  }
  await tellDoctor({ id }, "cancelled");
  return { ok: true, data: { id } };
}

/** "مواعيدي": accept or decline the time the clinic proposed, by appointment id (the account has no link token). */
export async function respondToMyProposal(input: { id: string; accept: boolean }): Promise<ActionResult<{ state: "accepted" | "declined" }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("respond_to_my_proposal", { p_id: input.id, p_accept: input.accept });
  const answer = data as { ok: true; state: "accepted" | "declined" } | { ok: false; error: string } | null;
  if (error || !answer) {
    console.error("respond_to_my_proposal failed", error);
    return fail("unknown", UNKNOWN);
  }
  if (!answer.ok) {
    return fail("proposal_expired", "انتهت مهلة الرد على هذا الوقت، أو تمّ الرد عليه من قبل. تواصل مع العيادة عبر واتساب لاختيار وقت جديد.");
  }
  await tellDoctor({ id: input.id }, answer.state);
  return { ok: true, data: { state: answer.state } };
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
  await tellDoctor({ token: input.token }, answer.state);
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
  await tellDoctor({ token }, "cancelled");
  return { ok: true, data: { token } };
}
