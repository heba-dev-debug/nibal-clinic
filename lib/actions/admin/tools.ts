"use server";

// Dashboard tools the browser calls (tasks 5.17, 5.20, 5.22; D-29). Reads that a Client Component needs are
// wrapped here, since lib/queries/admin is server-only.
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/staff";
import { getAffectedAppointments, searchAdmin } from "@/lib/queries/admin";
import type { AdminAppointment, SearchHit } from "@/lib/queries/types";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../types";
import { fail, guarded, replaceAnnouncement } from "./shared";
import { ltrDate } from "@/lib/ltr-date";

/** The search box at the top of the dashboard (5.22). */
export async function fetchSearch(q: string): Promise<SearchHit[]> {
  return searchAdmin(q);
}

/** Before closing: which appointments those hours would touch (5.17). */
export async function fetchAffected(opts: { clinicId?: string; startsAt: string; endsAt: string }): Promise<AdminAppointment[]> {
  return getAffectedAppointments(opts);
}

/**
 * Close a day or a few hours (5.17, D-29): no new bookings in that time. Existing appointments aren't touched here;
 * the dashboard cancels each one with its own message (cancelAppointment). Empty clinic = both clinics.
 */
export async function closeTime(input: {
  clinicId?: string;
  startsAt: string;
  endsAt: string;
  reason: string;
  announce: boolean;
}): Promise<ActionResult<{ id: string }>> {
  return guarded("close_time", async () => {
    await requirePermission("settings");
    if (!(Date.parse(input.endsAt) > Date.parse(input.startsAt))) return fail("invalid_input", "وقت النهاية لازم يكون بعد البداية.");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("time_off")
      .insert({ clinic_id: input.clinicId || null, starts_at: input.startsAt, ends_at: input.endsAt, reason: input.reason.trim() || null })
      .select("id")
      .single();
    if (error) throw error;
    if (input.announce) {
      await replaceAnnouncement({ text: await closureNotice(input), endsAt: input.endsAt });
      revalidatePath("/", "layout");
    }
    return { ok: true, data: { id: data.id } };
  });
}

/** "عيادة المغيّر مغلقة يوم الخميس، 15/10/2026 (سفر)." for the line at the top of the site. */
async function closureNotice(input: { clinicId?: string; startsAt: string; endsAt: string; reason: string }): Promise<string> {
  let place = "العيادة";
  if (input.clinicId) {
    const supabase = await createClient();
    const { data } = await supabase.from("clinics").select("name").eq("id", input.clinicId).maybeSingle();
    if (data) place = data.name;
  }
  const day = (iso: string) => ltrDate(new Intl.DateTimeFormat("ar-PS-u-nu-latn", { timeZone: "Asia/Hebron", weekday: "long", day: "numeric", month: "numeric", year: "numeric" }).format(new Date(iso)));
  const first = day(input.startsAt);
  const last = day(new Date(Date.parse(input.endsAt) - 1).toISOString());
  const reason = input.reason.trim();
  return `${place} مغلقة ${first === last ? `يوم ${first}` : `من ${first} حتى ${last}`}${reason ? ` (${reason})` : ""}.`;
}
