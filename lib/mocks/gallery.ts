// MOCK until #32 (2.6) and 5.23 — replace with getGallery() from @/lib/queries and A's lib/actions/admin/gallery.ts.
// Illustrations only (public/images/cases), never real patient photos. Kept in server memory so the preview
// dashboard can add a case and see it on /cases until the dev server restarts.
import type { ActionResult, GalleryItem } from "./types";

export type GalleryAdminItem = GalleryItem & { consentConfirmed: boolean; consentNote: string | null; visible: boolean };

let items: GalleryAdminItem[] = [
  { id: "g1", category: "تبييض", title: "تبييض بجلسة واحدة", description: "ابتسامة أفتح بدرجات واضحة، بمظهر طبيعي.", beforeUrl: "/images/cases/whitening-before.svg", afterUrl: "/images/cases/whitening-after.svg", consentConfirmed: true, consentNote: null, visible: true },
  { id: "g2", category: "تلبيس", title: "تعويض سنّ أمامي", description: "تلبيسة بلون الأسنان الطبيعي تملأ الفراغ.", beforeUrl: "/images/cases/crown-before.svg", afterUrl: "/images/cases/crown-after.svg", consentConfirmed: true, consentNote: null, visible: true },
  { id: "g3", category: "تقويم", title: "ترتيب الأسنان الأمامية", description: "نتيجة خطة تقويم مع أخصائية التقويم.", beforeUrl: "/images/cases/ortho-before.svg", afterUrl: "/images/cases/ortho-after.svg", consentConfirmed: true, consentNote: null, visible: true },
];

const publicView = ({ id, category, title, description, beforeUrl, afterUrl }: GalleryAdminItem): GalleryItem => ({ id, category, title, description, beforeUrl, afterUrl });

export async function getGallery(opts: { category?: string } = {}): Promise<GalleryItem[]> {
  return items.filter((i) => i.visible && i.consentConfirmed && (!opts.category || i.category === opts.category)).map(publicView);
}

export async function getGalleryAdmin(): Promise<GalleryAdminItem[]> {
  return items;
}

export async function saveGalleryItem(item: Omit<GalleryAdminItem, "id"> & { id?: string }): Promise<ActionResult<GalleryAdminItem>> {
  // D-19: no case without the patient's written consent (A enforces this with a CHECK in the database too).
  if (!item.consentConfirmed) return { ok: false, error: { code: "invalid_input", message: "لازم تأكّدي إنه في موافقة مكتوبة من المريض." } };
  if (!item.beforeUrl || !item.afterUrl) return { ok: false, error: { code: "invalid_input", message: "أضيفي صورة قبل وصورة بعد." } };
  if (item.title.trim().length < 2 || item.category.trim().length < 2) return { ok: false, error: { code: "invalid_input", message: "اكتبي نوع الحالة وعنوانها." } };
  const saved: GalleryAdminItem = { ...item, id: item.id ?? `g-${Date.now()}`, title: item.title.trim(), category: item.category.trim() };
  items = item.id ? items.map((i) => (i.id === item.id ? saved : i)) : [saved, ...items];
  return { ok: true, data: saved };
}

export async function deleteGalleryItem(id: string): Promise<ActionResult<{ id: string }>> {
  items = items.filter((i) => i.id !== id);
  return { ok: true, data: { id } };
}

export async function reorderGallery(ids: string[]): Promise<ActionResult<{ ids: string[] }>> {
  items = ids.map((id) => items.find((i) => i.id === id)!).filter(Boolean);
  return { ok: true, data: { ids } };
}
