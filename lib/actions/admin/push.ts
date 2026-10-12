"use server";

// The doctor turns notifications on or off on this device (task 3.6). Any active staff member manages their own
// devices; the database checks it's really theirs (push_subscriptions policy).
import { getStaff } from "@/lib/auth/staff";
import { pushToStaff } from "@/lib/notify/push";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../types";
import { fail, guarded } from "./shared";

export type DeviceInput = { endpoint: string; keys: { p256dh: string; auth: string }; userAgent?: string };

const B64URL = /^[A-Za-z0-9_-]+$/;

export async function savePushDevice(input: DeviceInput): Promise<ActionResult<null>> {
  return guarded("save_push_device", async () => {
    const staff = await getStaff();
    if (!staff) return fail("forbidden");
    if (!/^https:\/\//.test(input.endpoint) || !B64URL.test(input.keys.p256dh) || !B64URL.test(input.keys.auth)) return fail("invalid_input");
    const supabase = await createClient();
    // the same browser again (new keys after a reset) replaces its row
    const { error } = await supabase.from("push_subscriptions").upsert(
      { staff_id: staff.id, endpoint: input.endpoint, p256dh: input.keys.p256dh, auth: input.keys.auth, user_agent: input.userAgent?.slice(0, 300) ?? null },
      { onConflict: "endpoint" },
    );
    if (error) throw error;
    return { ok: true, data: null };
  });
}

export async function removePushDevice(endpoint: string): Promise<ActionResult<null>> {
  return guarded("remove_push_device", async () => {
    const supabase = await createClient();
    const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
    if (error) throw error;
    return { ok: true, data: null };
  });
}

/** "جرّبي": a test notification to my own devices, right after turning them on. */
export async function sendTestPush(): Promise<ActionResult<{ sent: number }>> {
  return guarded("send_test_push", async () => {
    const staff = await getStaff();
    if (!staff) return fail("forbidden");
    const out = await pushToStaff({ title: "الإشعارات شغّالة ✓", body: "هيك رح يوصلك كل طلب موعد جديد.", url: "/admin" }, [staff.id]);
    if (out.sent) return { ok: true, data: { sent: out.sent } };
    // say exactly what's wrong, so it can be fixed (the doctor can pass it on to whoever set the site up)
    const why: Record<NonNullable<typeof out.problem>, string> = {
      no_keys: "الإشعارات مش مفعّلة على السيرفر بعد (مفاتيح VAPID ناقصة). خبّري هبة.",
      no_devices: "ما في جهاز محفوظ. اكبسي «فعّل الإشعارات على هذا الجهاز» أول، وبعدين جرّبي.",
      refused: `خدمة الإشعارات رفضت الإرسال (${(out.statuses ?? []).join("، ")}). اكبسي «فعّل الإشعارات» مرة ثانية على هذا الجهاز.`,
      error: "صار خطأ بالإرسال. جرّبي بعد شوي.",
    };
    return fail("unknown", why[out.problem ?? "error"]);
  });
}
