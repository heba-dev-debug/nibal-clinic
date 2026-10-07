"use server";

// Preview only: server actions around the mocks, so what the doctor saves in the preview really changes the site
// (the mock keeps it in server memory until the dev server restarts). A replaces these with lib/actions/admin/tools.ts.
import { saveAnnouncement, saveSiteContent } from "@/lib/mocks/admin-tools";
import type { SiteContent } from "@/lib/mocks/types";

export async function saveSiteContentAction(next: SiteContent) {
  return saveSiteContent(next);
}

export async function saveAnnouncementAction(next: { text: string; endsAt: string | null } | null) {
  return saveAnnouncement(next);
}

// Cases (D-19), preview only.
import { deleteGalleryItem, reorderGallery, saveGalleryItem, type GalleryAdminItem } from "@/lib/mocks/gallery";

export async function saveGalleryItemAction(item: Omit<GalleryAdminItem, "id"> & { id?: string }) {
  return saveGalleryItem(item);
}

export async function deleteGalleryItemAction(id: string) {
  return deleteGalleryItem(id);
}

export async function reorderGalleryAction(ids: string[]) {
  return reorderGallery(ids);
}
