import type { StudioMode } from '../types/greeting';

export interface CompressedImageResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
}

const TARGET_MAX_BYTES = 145 * 1024; // Strictly under 150 KB

function dataUrlByteLength(dataUrl: string): number {
  const base64Index = dataUrl.indexOf(',');
  if (base64Index === -1) return dataUrl.length;
  const base64 = dataUrl.slice(base64Index + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function supportsWebP(canvas: HTMLCanvasElement): boolean {
  try {
    return canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp');
  } catch {
    return false;
  }
}

export async function compressGreetingImage(
  file: File,
  mode: StudioMode
): Promise<CompressedImageResult> {
  const img = await loadImageFromFile(file);

  const maxW = mode === 'card916' ? 720 : 900;
  const maxH = mode === 'card916' ? 1280 : 900;

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  const scale = Math.min(1, maxW / width, maxH / height);
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  const mimeType = supportsWebP(canvas) ? 'image/webp' : 'image/jpeg';

  let currentW = width;
  let currentH = height;
  let bestDataUrl = '';
  let bestBytes = Infinity;

  // Try quality step-down, and if still over 145 KB, scale dimensions down slightly
  for (let dimStep = 0; dimStep < 3; dimStep++) {
    canvas.width = currentW;
    canvas.height = currentH;
    ctx.clearRect(0, 0, currentW, currentH);
    ctx.drawImage(img, 0, 0, currentW, currentH);

    for (let quality = 0.86; quality >= 0.35; quality -= 0.08) {
      const candidate = canvas.toDataURL(mimeType, Number(quality.toFixed(2)));
      const bytes = dataUrlByteLength(candidate);
      if (bytes < bestBytes) {
        bestBytes = bytes;
        bestDataUrl = candidate;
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

    currentW = Math.max(320, Math.round(currentW * 0.8));
    currentH = Math.max(320, Math.round(currentH * 0.8));
  }

  if (bestBytes > 150 * 1024) {
    throw new Error('Image could not be compressed under 150 KB. Please choose a smaller photo.');
  }

  return {
    dataUrl: bestDataUrl,
    sizeKb: Math.max(1, Math.round(bestBytes / 1024)),
    width: currentW,
    height: currentH,
  };
}
