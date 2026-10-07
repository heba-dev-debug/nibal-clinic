// Task 6.2: shrink a photo in the browser before upload (max 1600px, WebP), so phones' big photos upload fast.
export async function compressImage(file: File, maxSize = 1600, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", quality); // A: upload the Blob to the "gallery" bucket instead of keeping a data URL
}
