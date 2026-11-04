// The daily jobs (.github/workflows/bills-reminder.yml) call the site with the shared secret CRON_SECRET.
import "server-only";

/** Same length and same bytes, without leaking where they differ. */
function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** True when the request carries the right "Authorization: Bearer <CRON_SECRET>". */
export function cronAllowed(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  return !!secret && sameSecret(given, secret);
}
