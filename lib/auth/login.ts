// How a typed "phone or email" becomes the email Supabase signs in with (task 4.1, D-35). Server only.
// Every account signs in with email + password. An account made with a phone only gets an internal address
// built from the number (never shown, never mailed), so no SMS provider is needed.
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

const INTERNAL_DOMAIN = "phone.nibal-clinic.invalid";

/** "+970591234567" → "970591234567@phone.nibal-clinic.invalid". */
export function phoneEmail(phone: string): string {
  return `${phone.replace(/^\+/, "")}@${INTERNAL_DOMAIN}`;
}

export function isInternalEmail(email: string | undefined | null): boolean {
  return !!email && email.endsWith(`@${INTERNAL_DOMAIN}`);
}

export const isEmail = (login: string) => login.includes("@");

/**
 * What a patient may type for their number: +970…, 00970…, or a local 059… (Palestine first, then the 972 prefix,
 * since Jerusalem numbers use it). Returns E.164 candidates, most likely first.
 */
export function phoneCandidates(login: string): string[] {
  const s = login.replace(/[\s\-().]/g, "").replace(/^00/, "+");
  if (/^\+[0-9]{8,15}$/.test(s)) return [s];
  if (/^0[0-9]{8,10}$/.test(s)) return [`+970${s.slice(1)}`, `+972${s.slice(1)}`];
  return [];
}

/**
 * The emails to try for a typed login, in order. For a phone: the real email of the account linked to that patient
 * (if they signed up with one), then the internal address. Uses the secret key; the caller never sees the result.
 */
export async function loginEmails(login: string): Promise<string[]> {
  if (isEmail(login)) return [login.trim().toLowerCase()];
  const phones = phoneCandidates(login);
  if (!phones.length) return [];

  const admin = createAdminClient();
  const { data } = await admin.from("patients").select("phone, user_id").in("phone", phones).not("user_id", "is", null);
  const linked = await Promise.all(
    (data ?? []).map(async (p) => (await admin.auth.admin.getUserById(p.user_id!)).data.user?.email ?? null),
  );
  return [...new Set([...linked.filter((e): e is string => !!e), ...phones.map(phoneEmail)])];
}
