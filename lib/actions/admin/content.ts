"use server";

// The home page texts and the announcement (task 5.20, D-29). Need `settings`. They show on the site straight away.
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/staff";
import type { Announcement, SiteContent } from "@/lib/queries/types";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../types";
import { fail, guarded, replaceAnnouncement } from "./shared";

const LIMITS: Record<keyof SiteContent, number> = { heroTitle: 80, heroSubtitle: 120, heroText: 400, aboutTitle: 120, aboutText: 1200 };

export async function saveSiteContent(next: SiteContent): Promise<ActionResult<SiteContent>> {
  return guarded("save_site_content", async () => {
    await requirePermission("settings");
    const t = Object.fromEntries(Object.entries(next).map(([k, v]) => [k, String(v).trim()])) as SiteContent;
    if (!t.heroTitle) return fail("invalid_input", "العنوان الرئيسي ما بصير يكون فاضي.");
    const tooLong = (Object.keys(LIMITS) as (keyof SiteContent)[]).find((k) => t[k].length > LIMITS[k]);
    if (tooLong) return fail("invalid_input", `النص أطول من المسموح (${LIMITS[tooLong]} حرف).`);

    const supabase = await createClient();
    const [a, b] = await Promise.all([
      supabase.from("clinic_settings").update({ hero_title: t.heroTitle, hero_subtitle: t.heroSubtitle }).eq("id", true),
      supabase.from("site_content").update({ hero_text: t.heroText, about_title: t.aboutTitle, about_text: t.aboutText }).eq("id", true),
    ]);
    if (a.error) throw a.error;
    if (b.error) throw b.error;
    revalidatePath("/", "layout");
    return { ok: true, data: t };
  });
}

/** Puts up an announcement (it replaces the one showing now), or takes it down with null. */
export async function saveAnnouncement(next: { text: string; endsAt: string | null } | null): Promise<ActionResult<Announcement | null>> {
  return guarded("save_announcement", async () => {
    await requirePermission("settings");
    const text = next?.text.trim() ?? "";
    if (next && (text.length < 2 || text.length > 200)) return fail("invalid_input", "الإعلان بين حرفين و 200 حرف.");
    if (next?.endsAt && !(Date.parse(next.endsAt) > Date.now())) return fail("invalid_input", "تاريخ النهاية لازم يكون بعد اليوم.");

    const announcement = await replaceAnnouncement(next ? { text, endsAt: next.endsAt } : null);
    revalidatePath("/", "layout");
    return { ok: true, data: announcement };
  });
}
