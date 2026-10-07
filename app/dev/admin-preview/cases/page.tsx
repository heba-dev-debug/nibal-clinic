import GalleryEditor from "@/components/admin/GalleryEditor";
import { getGalleryAdmin } from "@/lib/mocks/gallery";
import { deleteGalleryItemAction, reorderGalleryAction, saveGalleryItemAction } from "../actions";

// Task 5.23 (R-11, D-19).
export default async function CasesAdminPreview() {
  const items = await getGalleryAdmin();
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-3xl">حالاتنا</h1>
      <p className="mb-6 text-sm text-muted-foreground">صور قبل وبعد بتطلع بصفحة «حالاتنا» بالموقع، وأول حالة بتطلع كعيّنة بالرئيسية. رتّبيهم بالأسهم.</p>
      <GalleryEditor items={items} actions={{ save: saveGalleryItemAction, remove: deleteGalleryItemAction, reorder: reorderGalleryAction }} />
    </div>
  );
}
