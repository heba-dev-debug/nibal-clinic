// New-request notifications on the doctor's phone (task 3.6, D-26). Server only.
// A booking comes from a visitor without an account, so this reads the devices with the secret key: it only ever
// sends to staff who can see appointments. The patient's name is in the message (the doctor asked for it); to keep it
// off a locked screen, the phone's setting "Show Previews: When Unlocked" hides the text until it's unlocked.
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendPush, type Vapid } from "./web-push";
import { ltrDate } from "@/lib/ltr-date";

function vapid(): Vapid | null {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject: process.env.VAPID_SUBJECT || "mailto:clinic@example.com" };
}

export type PushMessage = { title: string; body: string; url: string; tag?: string };

export type PushOutcome = {
  sent: number;
  failed: number;
  /** Why nothing went out: no server keys, no saved device, the push service refused, or an error. */
  problem?: "no_keys" | "no_devices" | "refused" | "error";
  /** The push service's answers for the failed devices (e.g. 403 = keys don't match the subscription). */
  statuses?: number[];
};

/** Sends to every device of the given staff (default: everyone who handles appointments). Never throws. */
export async function pushToStaff(message: PushMessage, staffIds?: string[]): Promise<PushOutcome> {
  const keys = vapid();
  if (!keys) {
    console.warn("Web Push is off: set NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (3.6).");
    return { sent: 0, failed: 0, problem: "no_keys" };
  }
  try {
    const supabase = createAdminClient();
    let q = supabase.from("push_subscriptions").select("id, endpoint, p256dh, auth, staff!inner (role, permissions, is_active)")
      .eq("staff.is_active", true);
    if (staffIds) q = q.in("staff_id", staffIds);
    const { data, error } = await q;
    if (error) throw error;
    const devices = (data as unknown as { id: string; endpoint: string; p256dh: string; auth: string; staff: { role: string; permissions: string[] } }[])
      .filter((d) => staffIds || d.staff.role === "owner" || d.staff.permissions.includes("appointments"));
    if (devices.length === 0) return { sent: 0, failed: 0, problem: "no_devices" };

    // the number on the app's icon: requests still waiting for her (set by the service worker)
    const { count } = await supabase.from("appointments").select("id", { count: "exact", head: true }).eq("status", "requested");
    const payload = JSON.stringify({ ...message, count: count ?? 0 });
    const results = await Promise.all(
      devices.map(async (d) => {
        try {
          return { id: d.id, status: await sendPush(d, payload, keys) };
        } catch (e) {
          console.error("Push failed", e);
          return { id: d.id, status: 0 };
        }
      }),
    );
    // 404/410: that browser turned notifications off or was reset; forget it.
    const gone = results.filter((r) => r.status === 404 || r.status === 410).map((r) => r.id);
    if (gone.length) await supabase.from("push_subscriptions").delete().in("id", gone);
    const ok = results.filter((r) => r.status >= 200 && r.status < 300).map((r) => r.id);
    if (ok.length) await supabase.from("push_subscriptions").update({ last_sent_at: new Date().toISOString() }).in("id", ok);
    const failed = results.filter((r) => !(r.status >= 200 && r.status < 300));
    if (failed.length) console.error("Push refused", failed.map((r) => r.status));
    return {
      sent: ok.length,
      failed: failed.length,
      problem: ok.length ? undefined : "refused",
      statuses: failed.map((r) => r.status),
    };
  } catch (e) {
    console.error("Couldn't send the notifications", e);
    return { sent: 0, failed: 0, problem: "error" };
  }
}

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  ltrDate(new Intl.DateTimeFormat("ar-PS-u-nu-latn", { timeZone: "Asia/Hebron", ...o }).format(new Date(iso)));

/** "طلب موعد جديد من سارة أحمد · #1024" / "الخميس، 15/10/2026، 9:30 ص · عيادة المغيّر". */
export function newRequestMessage(r: { number: number; startsAt: string; clinicName: string; patientName?: string }): PushMessage {
  return {
    title: `طلب موعد جديد${r.patientName ? ` من ${r.patientName}` : ""} · #${r.number}`,
    body: `${fmt(r.startsAt, { weekday: "long", day: "numeric", month: "numeric", year: "numeric" })}، ${fmt(r.startsAt, { hour: "numeric", minute: "2-digit" })} · ${r.clinicName}`,
    url: "/admin/requests",
    tag: `request-${r.number}`,
  };
}

export type PatientReply = "accepted" | "declined" | "cancelled";

const REPLY_TITLES: Record<PatientReply, string> = {
  accepted: "وافق على الوقت المقترح",
  declined: "بدّه وقت ثاني",
  cancelled: "ألغى موعده",
};

/**
 * The patient answered (from the link or "مواعيدي"): tells the doctor at once. Finds the appointment by its id or by
 * the link's token (only its sha256 is stored). Never throws.
 */
export async function notifyPatientReply(by: { id: string } | { token: string }, reply: PatientReply): Promise<void> {
  try {
    const supabase = createAdminClient();
    let q = supabase.from("appointments").select("number, starts_at, clinics (name), patients (full_name)");
    if ("id" in by) q = q.eq("id", by.id);
    else {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(by.token));
      const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
      q = q.or(`proposal_token_hash.eq.${hash},access_token_hash.eq.${hash}`);
    }
    const { data } = await q.limit(1).maybeSingle();
    if (!data) return;
    const a = data as unknown as { number: number; starts_at: string; clinics: { name: string } | null; patients: { full_name: string } | null };
    await pushToStaff({
      title: `${a.patients?.full_name ?? "المريض"}: ${REPLY_TITLES[reply]} · #${a.number}`,
      body: `${fmt(a.starts_at, { weekday: "long", day: "numeric", month: "numeric", year: "numeric" })}، ${fmt(a.starts_at, { hour: "numeric", minute: "2-digit" })}${a.clinics ? ` · ${a.clinics.name}` : ""}`,
      url: reply === "declined" ? "/admin/requests" : "/admin",
      tag: `reply-${a.number}`,
    });
  } catch (e) {
    console.error("Couldn't tell the doctor about the patient's answer", e);
  }
}
