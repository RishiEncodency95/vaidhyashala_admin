/**
 * Makes a photo small enough for the "max image upload size" setting before it is uploaded:
 * it is redrawn at most 2560 px on its longest side and saved as WebP (JPEG where the browser
 * cannot write WebP), lowering the quality and then the size step by step until it fits.
 * Animated GIFs and SVGs are never touched.
 */

const SHRINKABLE = /^image\/(jpeg|jpg|png|webp|bmp|avif)$/i;
const MAX_SIDE = 2560;
const QUALITIES = [0.86, 0.78, 0.7, 0.6];
const SIZE_STEPS = 5;

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

const renamed = (name: string, type: string) => {
  const ext = type === "image/webp" ? "webp" : "jpg";
  return `${(name || "image").replace(/\.[^.]+$/, "")}.${ext}`;
};

/** A copy of `file` under `maxKB`, or null when it cannot be made that small (or is not a photo) */
export async function shrinkImageToFit(file: File, maxKB: number): Promise<File | null> {
  if (typeof document === "undefined" || typeof createImageBitmap === "undefined") return null;
  if (!SHRINKABLE.test(file.type)) return null;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }

  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    let scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    for (let step = 0; step < SIZE_STEPS; step++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of QUALITIES) {
        let blob = await toBlob(canvas, "image/webp", quality);
        // Browsers that cannot write WebP hand back a PNG: use JPEG there instead
        if (blob && blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", quality);
        if (!blob) return null;
        if (blob.size / 1024 <= maxKB) return new File([blob], renamed(file.name, blob.type), { type: blob.type });
      }
      scale *= 0.8;
    }
    return null;
  } finally {
    bitmap.close();
  }
}
