"use server";

// The doctor's settings (tasks 5.5, 5.7, 5.10, 5.15; D-17, D-25, D-28, D-29). All need `settings`.
// What she saves shows on the site straight away: the site reads the same tables.
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/staff";
import { addDays, hebronToIso } from "@/lib/queries/time";
import type { BookingRules, Clinic, DoctorSession, TimeOffItem, VisitingDoctor } from "@/lib/queries/types";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, ServiceInput } from "../types";
import { fail, guarded } from "./shared";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE = /^\+[0-9]{8,15}$/;

/** A new URL name for a row the doctor adds in Arabic: "service-lq3x9k". */
const newSlug = (prefix: string) => `${prefix}-${Date.now().toString(36)}`;

/** The public pages show these tables; refresh them after a change. */
function refreshSite() {
  revalidatePath("/", "layout");
}

// ---------- services and prices (5.5) ----------

/** Adds a service (no id) or saves one, with its clinics and who performs it. */
export async function saveService(input: ServiceInput): Promise<ActionResult<{ id: string; slug: string }>> {
  return guarded("save_service", async () => {
    await requirePermission("settings");
    const name = input.name.ar.trim();
    if (name.length < 2) return fail("invalid_input", "اكتبي اسم الخدمة.");
    if (!input.category.trim()) return fail("invalid_input", "اختاري الفئة.");
    if (!(input.durationMin >= 5 && input.durationMin <= 480)) return fail("invalid_input", "المدة بين 5 دقائق و 8 ساعات.");
    if (input.priceFrom != null && !(input.priceFrom >= 0)) return fail("invalid_input", "السعر غير صحيح.");
    if (input.clinicIds.length === 0) return fail("invalid_input", "اختاري عيادة وحدة على الأقل.");
    if (input.doctorIds.length === 0) return fail("invalid_input", "اختاري مين بيعمل الخدمة.");

    const supabase = await createClient();
    const row = {
      name: { ...input.name, ar: name },
      category: input.category.trim(),
      icon: input.icon,
      short_description: input.shortDescription.trim(),
      description: input.description.trim(),
      duration_min: input.durationMin,
      price_from: input.priceFrom,
      show_price: input.showPrice && input.priceFrom != null,
      is_visible: input.visible,
    };

    let id = input.id;
    let slug: string;
    if (id) {
      const { data, error } = await supabase.from("services").update(row).eq("id", id).select("slug").single();
      if (error) throw error;
      slug = data.slug;
    } else {
      const { data: last } = await supabase.from("services").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle();
      const { data, error } = await supabase
        .from("services")
        .insert({ ...row, slug: newSlug("service"), sort: (last?.sort ?? 0) + 1 })
        .select("id, slug")
        .single();
      if (error) throw error;
      id = data.id;
      slug = data.slug;
    }

    await replaceLinks("clinic_services", "clinic_id", id, input.clinicIds);
    await replaceLinks("doctor_services", "doctor_id", id, input.doctorIds);
    refreshSite();
    return { ok: true, data: { id, slug } };
  });
}

/** Makes a service's clinics (or doctors) exactly `ids`: adds the new links first, then removes the old ones. */
async function replaceLinks(table: "clinic_services" | "doctor_services", column: "clinic_id" | "doctor_id", serviceId: string, ids: string[]) {
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).select(column).eq("service_id", serviceId);
  if (error) throw error;
  const current = (data as unknown as Record<string, string>[]).map((r) => r[column]);
  const add = ids.filter((x) => !current.includes(x));
  const remove = current.filter((x) => !ids.includes(x));
  if (add.length) {
    const { error: e } = await supabase.from(table).insert(add.map((x) => ({ service_id: serviceId, [column]: x })) as never);
    if (e) throw e;
  }
  if (remove.length) {
    const { error: e } = await supabase.from(table).delete().eq("service_id", serviceId).in(column, remove);
    if (e) throw e;
  }
}

/** The order on the site: ids from first to last. */
export async function reorderServices(ids: string[]): Promise<ActionResult<null>> {
  return guarded("reorder_services", async () => {
    await requirePermission("settings");
    const supabase = await createClient();
    const results = await Promise.all(ids.map((id, i) => supabase.from("services").update({ sort: i + 1 }).eq("id", id)));
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
    refreshSite();
    return { ok: true, data: null };
  });
}

// ---------- clinics, hours and days off (5.7) ----------

/**
 * A clinic's details and its weekly hours (R-1). The hours are the resident doctors' (D-28: visiting doctors come on
 * dates instead). New days are added first, so a clash with the other clinic stops before anything is removed.
 */
export async function saveClinic(input: Pick<Clinic, "id" | "name" | "area" | "address" | "mapUrl" | "phone" | "days" | "opensAt" | "closesAt">): Promise<ActionResult<{ id: string }>> {
  return guarded("save_clinic", async () => {
    await requirePermission("settings");
    if (input.name.trim().length < 2) return fail("invalid_input", "اكتبي اسم العيادة.");
    const phone = input.phone?.replace(/[\s-]/g, "") || null;
    if (phone && !PHONE.test(phone)) return fail("invalid_phone");
    if (input.mapUrl && !/^https:\/\//.test(input.mapUrl)) return fail("invalid_input", "رابط الخريطة لازم يبلّش بـ https://");
    if (!TIME.test(input.opensAt) || !TIME.test(input.closesAt) || input.closesAt <= input.opensAt) {
      return fail("invalid_input", "ساعة الإغلاق لازم تكون بعد ساعة الفتح.");
    }
    const days = [...new Set(input.days)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);

    const supabase = await createClient();
    const { error } = await supabase
      .from("clinics")
      .update({ name: input.name.trim(), area: input.area.trim(), address: input.address?.trim() || null, map_url: input.mapUrl || null, phone })
      .eq("id", input.id);
    if (error) throw error;

    const { data: doctors, error: e1 } = await supabase.from("doctors").select("id").eq("is_visiting", false);
    if (e1) throw e1;
    const { data: hours, error: e2 } = await supabase.from("working_hours").select("id, doctor_id, weekday").eq("clinic_id", input.id)
      .in("doctor_id", doctors.map((d) => d.id));
    if (e2) throw e2;

    const added = doctors.flatMap((d) => days.filter((w) => !hours.some((h) => h.doctor_id === d.id && h.weekday === w))
      .map((weekday) => ({ clinic_id: input.id, doctor_id: d.id, weekday, starts: input.opensAt, ends: input.closesAt })));
    if (added.length) {
      const { error: e } = await supabase.from("working_hours").insert(added);
      if (e?.code === "23P01") return fail("invalid_input", "الدكتورة عندها دوام بالعيادة الثانية بنفس اليوم والساعة. عدّلي الثانية أول.");
      if (e) throw e;
    }
    const kept = hours.filter((h) => days.includes(h.weekday)).map((h) => h.id);
    if (kept.length) {
      const { error: e } = await supabase.from("working_hours").update({ starts: input.opensAt, ends: input.closesAt }).in("id", kept);
      if (e?.code === "23P01") return fail("invalid_input", "الدكتورة عندها دوام بالعيادة الثانية بنفس الساعات. عدّلي الثانية أول.");
      if (e) throw e;
    }
    const removed = hours.filter((h) => !days.includes(h.weekday)).map((h) => h.id);
    if (removed.length) {
      const { error: e } = await supabase.from("working_hours").delete().in("id", removed);
      if (e) throw e;
    }
    refreshSite();
    return { ok: true, data: { id: input.id } };
  });
}

/** Whole days off, from one date to another (included). Empty clinic = both clinics. */
export async function addTimeOff(input: { clinicId: string | null; from: string; to?: string; reason?: string }): Promise<ActionResult<TimeOffItem>> {
  return guarded("add_time_off", async () => {
    await requirePermission("settings");
    const to = input.to || input.from;
    if (!DATE.test(input.from) || !DATE.test(to) || to < input.from) return fail("invalid_input", "تأكّدي من التاريخين.");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("time_off")
      .insert({ clinic_id: input.clinicId, starts_at: hebronToIso(input.from), ends_at: hebronToIso(addDays(to, 1)), reason: input.reason?.trim() || null })
      .select("id, clinic_id, starts_at, ends_at, reason, clinics (name)")
      .single();
    if (error) throw error;
    return {
      ok: true,
      data: { id: data.id, clinicId: data.clinic_id, clinicName: data.clinics?.name ?? null, startsAt: data.starts_at, endsAt: data.ends_at, reason: data.reason },
    };
  });
}

export async function deleteTimeOff(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("delete_time_off", async () => {
    await requirePermission("settings");
    const supabase = await createClient();
    const { error, count } = await supabase.from("time_off").delete({ count: "exact" }).eq("id", id);
    if (error) throw error;
    return count ? { ok: true, data: { id } } : fail("invalid_input");
  });
}

// ---------- visiting doctors and their days (5.15, D-28) ----------

export async function addVisitingDoctor(input: { name: string; title: string }): Promise<ActionResult<VisitingDoctor>> {
  return guarded("add_visiting_doctor", async () => {
    await requirePermission("settings");
    const name = input.name.trim();
    if (name.length < 2) return fail("invalid_input", "اكتبي اسم الطبيب.");
    const supabase = await createClient();
    const { data: last } = await supabase.from("doctors").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await supabase
      .from("doctors")
      .insert({ slug: newSlug("doctor"), name, title: input.title.trim(), is_visiting: true, sort: (last?.sort ?? 0) + 1 })
      .select("id, name, title")
      .single();
    if (error) throw error;
    return { ok: true, data: { ...data, serviceNames: [] } };
  });
}

/** One visit day, or the same weekday for `repeat` weeks. */
export async function addDoctorSessions(input: {
  doctorId: string; clinicId: string; date: string; starts: string; ends: string; repeat: number;
}): Promise<ActionResult<DoctorSession[]>> {
  return guarded("add_doctor_sessions", async () => {
    await requirePermission("settings");
    if (!DATE.test(input.date)) return fail("invalid_input", "اختاري التاريخ.");
    if (!TIME.test(input.starts) || !TIME.test(input.ends) || input.ends <= input.starts) return fail("invalid_input", "ساعة النهاية لازم تكون بعد البداية.");
    const repeat = Math.min(Math.max(Math.trunc(input.repeat) || 1, 1), 12);
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("doctor_sessions")
      .insert(Array.from({ length: repeat }, (_, i) => ({
        doctor_id: input.doctorId, clinic_id: input.clinicId, date: addDays(input.date, i * 7), starts: input.starts, ends: input.ends,
      })))
      .select("id, doctor_id, clinic_id, date, starts, ends, clinics (name), doctors (name)");
    if (error) throw error;
    refreshSite();
    return {
      ok: true,
      data: data.map((s) => ({
        id: s.id, doctorId: s.doctor_id, clinicId: s.clinic_id, clinicName: s.clinics?.name ?? "", doctorName: s.doctors?.name ?? "",
        date: s.date, starts: s.starts.slice(0, 5), ends: s.ends.slice(0, 5),
      })),
    };
  });
}

/** Removes a visit day. Its appointments stay: the doctor cancels them with a message ("إغلاق يوم أو وقت"). */
export async function deleteDoctorSession(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("delete_doctor_session", async () => {
    await requirePermission("settings");
    const supabase = await createClient();
    const { error, count } = await supabase.from("doctor_sessions").delete({ count: "exact" }).eq("id", id);
    if (error) throw error;
    refreshSite();
    return count ? { ok: true, data: { id } } : fail("invalid_input");
  });
}

// ---------- doctors (5.6) ----------

/** Name, title and a short bio. A hidden doctor can't be booked and doesn't show on the site. */
export async function updateDoctor(input: { id: string; name: string; title: string; bio: string; visible: boolean }): Promise<ActionResult<{ id: string }>> {
  return guarded("update_doctor", async () => {
    await requirePermission("settings");
    const name = input.name.trim();
    if (name.length < 2) return fail("invalid_input", "اكتبي اسم الطبيب.");
    const supabase = await createClient();
    const { error, count } = await supabase
      .from("doctors")
      .update({ name, title: input.title.trim().slice(0, 120), bio: input.bio.trim().slice(0, 1000), is_visible: input.visible }, { count: "exact" })
      .eq("id", input.id);
    if (error) throw error;
    refreshSite();
    return count ? { ok: true, data: { id: input.id } } : fail("invalid_input");
  });
}

// ---------- booking rules (5.10) ----------

export async function saveBookingRules(input: BookingRules): Promise<ActionResult<BookingRules>> {
  return guarded("save_booking_rules", async () => {
    await requirePermission("settings");
    const ok = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
    if (!ok(input.minNoticeHours, 0, 168) || !ok(input.maxDaysAhead, 1, 365) || !ok(input.proposalHoldHours, 1, 168) || !ok(input.cancelBeforeHours, 0, 168)) {
      return fail("invalid_input", "تأكّدي من الأرقام: أبعد يوم بين 1 و 365، ومهلة الرد بين 1 و 168 ساعة.");
    }
    const supabase = await createClient();
    const { error } = await supabase
      .from("clinic_settings")
      .update({
        min_notice_hours: input.minNoticeHours, max_days_ahead: input.maxDaysAhead,
        proposal_hold_hours: input.proposalHoldHours, cancel_before_hours: input.cancelBeforeHours,
      })
      .eq("id", true);
    if (error) throw error;
    return { ok: true, data: input };
  });
}
