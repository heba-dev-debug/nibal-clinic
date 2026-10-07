// Task 6.1: puts a case photo (already shrunk to WebP by compress-image.ts, 6.2) in the "gallery" bucket, with the
// doctor's own session, straight from the browser: big photos never pass through our server. The database lets
// only `settings` upload (migration gallery_storage). Returns the public URL the editor shows and later saves.
import { createClient } from "@/lib/supabase/client";
import type { ActionResult } from "@/lib/actions/types";

export async function uploadCasePhoto(dataUrl: string): Promise<ActionResult<string>> {
  const blob = await (await fetch(dataUrl)).blob();
  const type = blob.type || "image/webp";
  const path = `cases/${crypto.randomUUID()}.${type === "image/jpeg" ? "jpg" : type.split("/")[1] ?? "webp"}`;
  const storage = createClient().storage.from("gallery");
  const { error } = await storage.upload(path, blob, { contentType: type, upsert: false });
  if (error) {
    console.error("Couldn't upload the photo", error.message);
    return { ok: false, error: { code: "unknown", message: "ما قدرنا نرفع الصورة. تأكّدي من الإنترنت وجرّبي مرة ثانية." } };
  }
  return { ok: true, data: storage.getPublicUrl(path).data.publicUrl };
}
