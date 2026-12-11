const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("That file couldn't be read."));
    reader.readAsDataURL(file);
  });

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file couldn't be read as an image."));
    img.src = src;
  });

/** True when a canvas export looks like a real image. */
export const isValidImageUrl = (url) => typeof url === "string" && url.startsWith("data:image/") && url.length > 200;

/**
 * Some browsers (for example Brave with strict privacy settings) return a solid-colour canvas instead of the
 * real picture. Detect that by checking whether the canvas contains any variation at all.
 */
export function isBlankCanvas(canvas) {
  try {
    const probe = document.createElement("canvas");
    probe.width = 16;
    probe.height = 16;
    const ctx = probe.getContext("2d");
    ctx.drawImage(canvas, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let min = 255;
    let max = 0;
    for (let i = 0; i < data.length; i += 4) {
      const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (lum < min) min = lum;
      if (lum > max) max = lum;
    }
    return max - min < 6;
  } catch {
    return true; // can't read pixels, so don't trust the canvas
  }
}

/** Makes sure we hold a data: URL (not a blob: or http: link). */
export async function ensureDataUrl(src) {
  if (src.startsWith("data:")) return src;
  const blob = await (await fetch(src)).blob();
  return readAsDataUrl(blob);
}

/**
 * Shrinks a big image to a smaller JPEG. Small images are returned untouched, and if the browser's canvas is
 * blocked or blank, the original image is kept so the photo never turns into a solid colour.
 */
export async function shrinkDataUrl(src, { max = 1024, quality = 0.72, keepBelow = 1_500_000 } = {}) {
  if (src.length <= keepBelow) return src;
  try {
    const img = await loadImage(src);
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    if (!isBlankCanvas(canvas)) {
      const out = canvas.toDataURL("image/jpeg", quality);
      if (isValidImageUrl(out)) return out;
    }
  } catch {
    /* fall through to the original */
  }
  return src;
}

/** Turns a chosen file into a data URL, shrinking it only when it is large. */
export async function compressImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file (JPG, PNG or WebP).");
  const original = await readAsDataUrl(file);
  await loadImage(original); // throws if the browser can't decode it
  return shrinkDataUrl(original);
}