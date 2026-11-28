/**
 * Removes EXIF/GPS and other metadata from photos before upload by
 * re-encoding the pixels through a canvas (PRD §6.7). PDFs and videos pass
 * through unchanged and are flagged as not stripped, so the backend or a
 * reviewer knows to check them.
 */
const STRIPPABLE = ['image/jpeg', 'image/png', 'image/webp'];

export async function stripMetadata(file: File): Promise<{ file: File; stripped: boolean }> {
  if (!STRIPPABLE.includes(file.type)) return { file, stripped: false };
  try {
    // 'from-image' applies the EXIF rotation to the pixels before the tag is dropped.
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { file, stripped: false };
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, file.type, 0.92));
    if (!blob) return { file, stripped: false };
    return { file: new File([blob], file.name, { type: file.type, lastModified: Date.now() }), stripped: true };
  } catch {
    return { file, stripped: false };
  }
}
