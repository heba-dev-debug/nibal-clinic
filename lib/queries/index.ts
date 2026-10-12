// The read side of the contract (task 1.12). Pages and server components import from "@/lib/queries" only.
// Server-only: called from Server Components; the browser goes through Server Actions in lib/actions.
//
// Every function reads Supabase (the last trial data went with 4.3). lib/mocks is only for /dev/admin-preview now.
import "server-only";

import { getStaff } from "@/lib/auth/staff";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { addDays, arabicTime, hebronToday, hhmm } from "./time";
import type {
  Announcement, Clinic, ClinicSettings, DoctorCard, GalleryItem, MyAppointment, MyBalance, Proposal,
  PublicAppointment, ServiceCard, ServiceDetail, SiteContent, Slot, Viewer, VisitingDay,
} from "./types";

export type * from "./types";
export { APPOINTMENT_STATUS_LABEL } from "./types";

// ---------- clinic and content (1.1, 1.8, 5.20) ----------

// A failed read is a real error: the page shows app/error.tsx instead of pretending the clinic has nothing.
function must<T>(result: { data: T; error: { message: string } | null }, what: string): NonNullable<T> {
  if (result.error || result.data == null) throw new Error(`Couldn't read ${what}: ${result.error?.message ?? "no data"}`);
  return result.data as NonNullable<T>;
}

export async function getSettings(): Promise<ClinicSettings> {
  const row = must(
    await createPublicClient().from("clinic_settings").select("name, phones, whatsapp, hero_title, hero_subtitle").single(),
    "clinic settings",
  );
  return { name: row.name, phones: row.phones, whatsapp: row.whatsapp, heroTitle: row.hero_title, heroSubtitle: row.hero_subtitle };
}

export async function getClinics(): Promise<Clinic[]> {
  const rows = must(
    await createPublicClient()
      .from("clinics")
      .select("id, slug, name, area, address, map_url, phone, working_hours (weekday, starts, ends)")
      .order("sort"),
    "clinics",
  );
  return rows.map((c) => {
    const hours = c.working_hours;
    const opens = hours.map((h) => h.starts).sort()[0];
    const closes = hours.map((h) => h.ends).sort().at(-1);
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      area: c.area,
      address: c.address,
      mapUrl: c.map_url,
      phone: c.phone,
      days: [...new Set(hours.map((h) => h.weekday))],
      hoursText: opens && closes ? `${arabicTime(opens)} – ${arabicTime(closes)}` : "",
      opensAt: opens ? hhmm(opens) : "",
      closesAt: closes ? hhmm(closes) : "",
    };
  });
}

const SERVICE_COLUMNS =
  "id, slug, name, category, icon, short_description, description, duration_min, price_from, show_price, clinic_services (clinic_id)";

type ServiceRow = {
  id: string; slug: string; name: unknown; category: string; icon: string | null; short_description: string;
  description: string; duration_min: number; price_from: number | null; show_price: boolean; clinic_services: { clinic_id: string }[];
};

function toServiceCard(s: ServiceRow): ServiceCard {
  return {
    id: s.id,
    slug: s.slug,
    name: s.name as ServiceCard["name"],
    category: s.category,
    icon: s.icon,
    shortDescription: s.short_description,
    durationMin: s.duration_min,
    priceFrom: s.price_from,
    showPrice: s.show_price,
    clinicIds: s.clinic_services.map((cs) => cs.clinic_id),
  };
}

export async function getServices(opts: { clinicId?: string } = {}): Promise<ServiceCard[]> {
  const rows = must(await createPublicClient().from("services").select(SERVICE_COLUMNS).order("sort"), "services");
  const cards = rows.map(toServiceCard);
  return opts.clinicId ? cards.filter((s) => s.clinicIds.includes(opts.clinicId!)) : cards;
}

export async function getService(slug: string): Promise<ServiceDetail | null> {
  const row = must(await createPublicClient().from("services").select(SERVICE_COLUMNS).eq("slug", slug).limit(1), "service")[0];
  return row ? { ...toServiceCard(row), description: row.description || row.short_description } : null;
}

export async function getDoctors(): Promise<DoctorCard[]> {
  const rows = must(await createPublicClient().from("doctors").select("id, slug, name, title, photo_url").order("sort"), "doctors");
  return rows.map((d) => ({ id: d.id, slug: d.slug, name: d.name, title: d.title, photoUrl: d.photo_url }));
}

/** Upcoming visit days of the visiting doctors who do this service (D-28). Resident doctors have none. */
export async function getVisitingDays(opts: { serviceId: string }): Promise<VisitingDay[]> {
  const rows = must(
    await createPublicClient()
      .from("doctor_sessions")
      .select("date, starts, ends, clinic_id, clinics (name), doctors!inner (name, is_visiting, doctor_services!inner (service_id))")
      .eq("doctors.is_visiting", true)
      .eq("doctors.doctor_services.service_id", opts.serviceId)
      .gte("date", hebronToday())
      .order("date"),
    "visit days",
  );
  return rows.map((s) => ({
    date: s.date,
    clinicId: s.clinic_id,
    clinicName: s.clinics?.name ?? "",
    doctorName: s.doctors.name,
    starts: hhmm(s.starts),
    ends: hhmm(s.ends),
  }));
}

export async function getGallery(opts: { category?: string } = {}): Promise<GalleryItem[]> {
  const supabase = createPublicClient();
  let query = supabase.from("gallery_items").select("id, category, title, description, before_path, after_path").order("sort");
  if (opts.category) query = query.eq("category", opts.category);
  const rows = must(await query, "cases");
  // images live in the public Storage bucket "gallery" (5.23)
  const url = (path: string) => supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
  return rows.map((g) => ({
    id: g.id,
    category: g.category,
    title: g.title,
    description: g.description || null,
    beforeUrl: url(g.before_path),
    afterUrl: url(g.after_path),
  }));
}

/** The home page texts (5.20): the hero title and subtitle from clinic_settings, the rest from site_content. */
export async function getSiteContent(): Promise<SiteContent> {
  const supabase = createPublicClient();
  const [settings, content] = await Promise.all([
    supabase.from("clinic_settings").select("hero_title, hero_subtitle").single(),
    supabase.from("site_content").select("hero_text, about_title, about_text").single(),
  ]);
  const s = must(settings, "clinic settings");
  const c = must(content, "site texts");
  return { heroTitle: s.hero_title, heroSubtitle: s.hero_subtitle, heroText: c.hero_text, aboutTitle: c.about_title, aboutText: c.about_text };
}

/**
 * The announcement showing now, or null. The database only lets visitors see the current one (5.20).
 * It's on every page, so a failed read only hides the line instead of breaking the whole site.
 */
export async function getAnnouncement(): Promise<Announcement | null> {
  const { data, error } = await createPublicClient()
    .from("announcements").select("id, text, ends_at").order("starts_at", { ascending: false }).limit(1);
  if (error) {
    console.error("Couldn't read the announcement", error.message);
    return null;
  }
  const a = data[0];
  return a ? { id: a.id, text: a.text, endsAt: a.ends_at } : null;
}

// ---------- booking (1.5, D-30: the server decides what is free) ----------

/** The next `days` days (default 14) from today, each marked open if it still has a free time (D-30). */
export async function getOpenDays(opts: { clinicId: string; serviceId: string; days?: number }): Promise<{ date: string; open: boolean }[]> {
  const from = hebronToday();
  const all = Array.from({ length: opts.days ?? 14 }, (_, i) => addDays(from, i));
  const open = new Set(
    must(
      await createPublicClient().rpc("get_open_days", {
        p_clinic_id: opts.clinicId, p_service_id: opts.serviceId, p_from: from, p_to: all.at(-1)!,
      }),
      "open days",
    ),
  );
  return all.map((date) => ({ date, open: open.has(date) }));
}

export async function getAvailableSlots(opts: { clinicId: string; serviceId: string; date: string }): Promise<Slot[]> {
  const rows = must(
    await createPublicClient().rpc("get_available_slots", {
      p_clinic_id: opts.clinicId, p_service_id: opts.serviceId, p_date: opts.date,
    }),
    "free times",
  );
  return rows.map((s) => ({ startsAt: s.starts_at, clinicId: opts.clinicId, doctorId: s.doctor_id, doctorName: s.doctor_name }));
}

// ---------- the patient (4.1, 3.8, 3.9) ----------

/** Who is looking: a visitor, a signed-in patient, or the clinic's staff (D-27). Reads the session cookie. */
export async function getViewer(): Promise<Viewer> {
  const staff = await getStaff();
  if (staff) return { kind: "staff", name: staff.name, role: staff.role, permissions: staff.permissions };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { kind: "guest" };
  const { data: patient } = await supabase.from("patients").select("full_name").eq("user_id", userId).maybeSingle();
  const metaName = (claims.claims.user_metadata as { full_name?: string } | undefined)?.full_name;
  return { kind: "patient", name: patient?.full_name ?? metaName ?? "" };
}

const OPEN: MyAppointment["status"][] = ["requested", "proposed", "confirmed"];

/** The signed-in patient's appointments, newest first (RLS: their own only). Empty for anyone else. */
export async function getMyAppointments(): Promise<MyAppointment[]> {
  const supabase = await createClient();
  const [appointments, settings] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, number, starts_at, status, previous_starts_at, clinics (name), services (name), doctors (name)")
      .order("starts_at", { ascending: false }),
    createPublicClient().from("clinic_settings").select("cancel_before_hours").single(),
  ]);
  const rows = must(appointments, "my appointments");
  // the same rule as cancel_my_appointment(): open, and not too close to the time
  const cancelUntil = Date.now() + (settings.data?.cancel_before_hours ?? 24) * 3600_000;
  return rows.map((a) => ({
    id: a.id,
    number: a.number,
    startsAt: a.starts_at,
    clinicName: a.clinics?.name ?? "",
    serviceName: (a.services?.name as { ar?: string } | null)?.ar ?? "",
    doctorName: a.doctors?.name ?? "",
    status: a.status,
    previousStartsAt: a.previous_starts_at,
    // the account answers a proposal by id (respondToMyProposal); tokens are for links without an account
    proposalToken: null,
    canCancel: OPEN.includes(a.status) && Date.parse(a.starts_at) > cancelUntil,
  }));
}

/** "مواعيدي": the signed-in patient's own balance and payments (get_my_balance), or null. */
export async function getMyBalance(): Promise<MyBalance | null> {
  const { data, error } = await (await createClient()).rpc("get_my_balance");
  if (error) {
    console.error("Couldn't read my balance", error.message);
    return null;
  }
  const b = data as { total_cost: number; total_paid: number; payments: { paid_at: string; amount: number }[] } | null;
  if (!b) return null;
  const totalCost = Number(b.total_cost);
  const totalPaid = Number(b.total_paid);
  return {
    totalCost, totalPaid, balance: totalCost - totalPaid,
    payments: b.payments.map((p) => ({ paidAt: p.paid_at, amount: Number(p.amount) })),
  };
}

/** The reply link of a proposed time (3.8). null for a link that never existed. */
export async function getProposal(token: string): Promise<Proposal | null> {
  const { data, error } = await createPublicClient().rpc("get_proposal", { p_token: token });
  if (error) throw new Error(`Couldn't read the proposal: ${error.message}`);
  const p = data as {
    appointment_number: number; clinic_name: string; service_name: string; requested_starts_at: string;
    proposed_starts_at: string; expires_at: string | null; state: Proposal["state"];
  } | null;
  if (!p) return null;
  return {
    appointmentNumber: p.appointment_number,
    clinicName: p.clinic_name,
    serviceName: p.service_name,
    requestedStartsAt: p.requested_starts_at,
    proposedStartsAt: p.proposed_starts_at,
    expiresAt: p.expires_at ?? p.proposed_starts_at,
    state: p.state,
  };
}

/** The private appointment link (3.9, D-33): this appointment only, first name, nothing medical. */
export async function getAppointmentByToken(token: string): Promise<PublicAppointment | null> {
  const { data, error } = await createPublicClient().rpc("get_appointment_by_token", { p_token: token });
  if (error) throw new Error(`Couldn't read the appointment: ${error.message}`);
  const a = data as {
    number: number; first_name: string; starts_at: string; clinic_name: string; clinic_address: string | null;
    map_url: string | null; service_name: string; status: PublicAppointment["status"]; cancel_reason: string | null;
    can_cancel: boolean; proposal: { requested_starts_at: string } | null;
  } | null;
  if (!a) return null;
  return {
    number: a.number,
    firstName: a.first_name,
    startsAt: a.starts_at,
    clinicName: a.clinic_name,
    clinicAddress: a.clinic_address,
    mapUrl: a.map_url,
    serviceName: a.service_name,
    status: a.status,
    cancelReason: a.cancel_reason,
    canCancel: a.can_cancel,
    // the private link itself answers the proposal (respond_to_proposal accepts it)
    proposal: a.proposal ? { token, requestedStartsAt: a.proposal.requested_starts_at } : null,
  };
}
