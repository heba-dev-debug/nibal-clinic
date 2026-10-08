"use server";

// "حالاتنا" from the dashboard (tasks 5.23, 6.1; D-19). Need `settings`. The photos are already in the "gallery"
// bucket (uploaded from the browser, components/admin/upload-photo.ts); here we save the case that links them.
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/staff";
import type { GalleryAdminItem } from "@/lib/queries/types";
import { supabaseUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../types";
import { fail, guarded } from "./shared";

type Draft = Omit<GalleryAdminItem, "id"> & { id?: string };

/** "https://….supabase.co/storage/v1/object/public/gallery/cases/a.webp" → "cases/a.webp". Only our bucket. */
function pathOf(url: string): string | null {
  const prefix = `${supabaseUrl()}/storage/v1/object/public/gallery/`;
  if (!url.startsWith(prefix)) return null;
  const path = decodeURIComponent(url.slice(prefix.length));
  return /^cases\/[a-z0-9-]+\.(webp|jpe?g|png)$/.test(path) ? path : null;
}

function refresh() {
  revalidatePath("/cases");
  revalidatePath("/");
}

export async function saveGalleryItem(item: Draft): Promise<ActionResult<GalleryAdminItem>> {
  return guarded("save_gallery_item", async () => {
    await requirePermission("settings");
    // D-19: no case without the patient's written consent (the database refuses it too).
    if (!item.consentConfirmed) return fail("invalid_input", "لازم تأكّدي إنه في موافقة مكتوبة من المريض.");
    const before = pathOf(item.beforeUrl);
    const after = pathOf(item.afterUrl);
    if (!before || !after) return fail("invalid_input", "أضيفي صورة قبل وصورة بعد.");
    const title = item.title.trim();
    const category = item.category.trim();
    if (title.length < 2 || category.length < 2) return fail("invalid_input", "اكتبي نوع الحالة وعنوانها.");

    const supabase = await createClient();
    const row = {
      category, title, description: item.description?.trim() ?? "", before_path: before, after_path: after,
      consent_confirmed: true, consent_note: item.consentNote?.trim() || null, is_visible: item.visible,
    };
    const columns = "id";
    const { data, error } = item.id
      ? await supabase.from("gallery_items").update(row).eq("id", item.id).select(columns).single()
      : await supabase.from("gallery_items").insert({ ...row, sort: await firstSort() }).select(columns).single();
    if (error) throw error;
    refresh();
    return { ok: true, data: { ...item, id: data.id, title, category, description: row.description || null, consentConfirmed: true } };
  });
}

/** New cases go first, like on the page. */
async function firstSort(): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.from("gallery_items").select("sort").order("sort").limit(1).maybeSingle();
  return (data?.sort ?? 1) - 1;
}

/** Removes the case and its two photos. */
export async function deleteGalleryItem(id: string): Promise<ActionResult<{ id: string }>> {
  return guarded("delete_gallery_item", async () => {
    await requirePermission("settings");
    const supabase = await createClient();
    const { data, error } = await supabase.from("gallery_items").delete().eq("id", id).select("before_path, after_path").maybeSingle();
    if (error) throw error;
    if (!data) return fail("invalid_input");
    const removed = await supabase.storage.from("gallery").remove([data.before_path, data.after_path]);
    // the case is gone from the site either way; a photo left behind is only a stray file
    if (removed.error) console.error("Couldn't remove the case photos", removed.error.message);
    refresh();
    return { ok: true, data: { id } };
  });
}

export async function reorderGallery(ids: string[]): Promise<ActionResult<{ ids: string[] }>> {
  return guarded("reorder_gallery", async () => {
    await requirePermission("settings");
    const supabase = await createClient();
    const results = await Promise.all(ids.map((id, i) => supabase.from("gallery_items").update({ sort: i + 1 }).eq("id", id)));
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
    refresh();
    return { ok: true, data: { ids } };
  });
}
