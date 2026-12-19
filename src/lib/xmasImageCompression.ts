export interface CompressedXmasPhoto {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

const TARGET_MAX_BYTES = 120 * 1024; // Target <= 120 KB
const HARD_MAX_BYTES = 150 * 1024; // Hard max 150 KB

function dataUrlBytes(dataUrl: string): number {
  const idx = dataUrl.indexOf(',');
  if (idx === -1) return dataUrl.length;
  const b64 = dataUrl.slice(idx + 1);
  const pad = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - pad;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read the selected photo.'));
    };
    img.src = url;
  });
}

export async function compressXmasPhoto(file: File): Promise<CompressedXmasPhoto> {
  const img = await loadImage(file);
  const maxW = 840;
  const maxH = 1120;

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  const scale = Math.min(1, maxW / width, maxH / height);
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  // Prefer WebP if supported, fall back to JPEG
  const testWebp = canvas.toDataURL('image/webp');
  const mimeType = testWebp.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';

  let currentW = width;
  let currentH = height;
  let bestUrl = '';
  let bestBytes = Infinity;

  for (let step = 0; step < 4; step++) {
    canvas.width = currentW;
    canvas.height = currentH;
    ctx.clearRect(0, 0, currentW, currentH);
    ctx.drawImage(img, 0, 0, currentW, currentH);

    for (let q = 0.84; q >= 0.3; q -= 0.08) {
      const candidate = canvas.toDataURL(mimeType, Number(q.toFixed(2)));
      const bytes = dataUrlBytes(candidate);
      if (bytes < bestBytes) {
        bestBytes = bytes;
        bestUrl = candidate;
      }
      if (bytes <= TARGET_MAX_BYTES) {
        return {
          dataUrl: candidate,
          sizeKb: Math.max(1, Math.round(bytes / 1024)),
          width: currentW,
          height: currentH,
        };
      }
    }

    currentW = Math.max(300, Math.round(currentW * 0.78));
    currentH = Math.max(300, Math.round(currentH * 0.78));
  }

  if (bestBytes > HARD_MAX_BYTES) {
    throw new Error('Photo could not be compressed under 150 KB. Please choose a smaller image.');
  }

  return {
    dataUrl: bestUrl,
    sizeKb: Math.max(1, Math.round(bestBytes / 1024)),
    width: currentW,
    height: currentH,
  };
}
