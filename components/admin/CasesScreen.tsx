// "حالاتنا" on real data (tasks 5.23, 6.1). Server Component: the /admin cases page renders <CasesScreen />
// once /admin is protected (5.1). Needs `settings`; the query and the bucket refuse without it.
import GalleryEditor from "./GalleryEditor";
import { getGalleryAdmin } from "@/lib/queries/admin";
import { deleteGalleryItem, reorderGallery, saveGalleryItem } from "@/lib/actions/admin/gallery";

export default async function CasesScreen() {
  const items = await getGalleryAdmin();
  return <GalleryEditor items={items} actions={{ save: saveGalleryItem, remove: deleteGalleryItem, reorder: reorderGallery }} uploadPhotos />;
}
