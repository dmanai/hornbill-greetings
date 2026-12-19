import * as THREE from 'three';
import { decompressFrames, parseGIF, type ParsedFrame } from 'gifuct-js';

export interface AnimatedGifTextureHandle {
  colorTex: THREE.CanvasTexture;
  firstFrameCanvas: HTMLCanvasElement;
  setPlaying: (playing: boolean) => void;
  resetToFirstFrame: () => void;
  update: (dtMs: number) => void;
  dispose: () => void;
}

function dataUrlToArrayBuffer(dataUrl: string): ArrayBuffer {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function drawCoverFromCanvas(
  src: HTMLCanvasElement,
  dstCtx: CanvasRenderingContext2D,
  dstW: number,
  dstH: number
) {
  const srcAspect = src.width / src.height;
  const dstAspect = dstW / dstH;
  let sx = 0;
  let sy = 0;
  let sw = src.width;
  let sh = src.height;

  if (srcAspect > dstAspect) {
    sw = src.height * dstAspect;
    sx = (src.width - sw) * 0.5;
  } else {
    sh = src.width / dstAspect;
    sy = (src.height - sh) * 0.5;
  }

  dstCtx.clearRect(0, 0, dstW, dstH);
  dstCtx.drawImage(src, sx, sy, sw, sh, 0, 0, dstW, dstH);
}

/**
 * Decodes an animated GIF data URL into a live THREE.CanvasTexture
 * respecting frame disposal methods and delays, plus a first-frame canvas
 * for generating the 3D depth map.
 */
export function createAnimatedGifTexture(
  gifDataUrl: string,
  targetW = 540,
  targetH = 960
): AnimatedGifTextureHandle {
  const buffer = dataUrlToArrayBuffer(gifDataUrl);
  const gif = parseGIF(buffer);
  const frames: ParsedFrame[] = decompressFrames(gif, true);
  if (!frames.length) {
    throw new Error('GIF contains no decodable frames.');
  }

  const gifW = Math.max(1, gif.lsd.width || frames[0].dims.width);
  const gifH = Math.max(1, gif.lsd.height || frames[0].dims.height);

  // Raw GIF compositor canvas
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = gifW;
  rawCanvas.height = gifH;
  const rawCtx = rawCanvas.getContext('2d');

  // Temporary patch canvas
  const patchCanvas = document.createElement('canvas');
  const patchCtx = patchCanvas.getContext('2d');

  // Output 9:16 cover canvas bound to Three.js texture
  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const outCtx = outCanvas.getContext('2d');

  // Pre-rendered frame snapshots for fast disposal-accurate looping
  const firstFrameCanvas = document.createElement('canvas');
  firstFrameCanvas.width = targetW;
  firstFrameCanvas.height = targetH;
  const firstCtx = firstFrameCanvas.getContext('2d');

  const composedFrames: Array<{ canvas: HTMLCanvasElement; delayMs: number }> = [];
  let prevBackup: ImageData | null = null;

  if (rawCtx && patchCtx && outCtx) {
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const { width, height, left, top } = f.dims;

      if (f.disposalType === 3) {
        prevBackup = rawCtx.getImageData(0, 0, gifW, gifH);
      }

      if (width > 0 && height > 0 && f.patch && f.patch.length === width * height * 4) {
        patchCanvas.width = width;
        patchCanvas.height = height;
        const clamped = new Uint8ClampedArray(f.patch.length);
        clamped.set(f.patch);
        const imageData = new ImageData(clamped, width, height);
        patchCtx.putImageData(imageData, 0, 0);
        rawCtx.drawImage(patchCanvas, left, top);
      }

      const snap = document.createElement('canvas');
      snap.width = targetW;
      snap.height = targetH;
      const sCtx = snap.getContext('2d');
      if (sCtx) {
        drawCoverFromCanvas(rawCanvas, sCtx, targetW, targetH);
      }

      if (i === 0 && firstCtx) {
        firstCtx.drawImage(snap, 0, 0);
      }

      composedFrames.push({
        canvas: snap,
        delayMs: Math.max(40, Number(f.delay) || 90),
      });

      if (f.disposalType === 2) {
        rawCtx.clearRect(left, top, width, height);
      } else if (f.disposalType === 3 && prevBackup) {
        rawCtx.putImageData(prevBackup, 0, 0);
        prevBackup = null;
      }
    }

    if (composedFrames.length > 0) {
      outCtx.drawImage(composedFrames[0].canvas, 0, 0);
    }
  }

  const colorTex = new THREE.CanvasTexture(outCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.needsUpdate = true;

  let currentIndex = 0;
  let elapsedMs = 0;
  let playing = true;
  let disposed = false;

  return {
    colorTex,
    firstFrameCanvas,
    setPlaying(nextPlaying: boolean) {
      playing = nextPlaying;
    },
    resetToFirstFrame() {
      currentIndex = 0;
      elapsedMs = 0;
      if (outCtx && composedFrames.length > 0) {
        outCtx.clearRect(0, 0, targetW, targetH);
        outCtx.drawImage(composedFrames[0].canvas, 0, 0);
        colorTex.needsUpdate = true;
      }
    },
    update(dtMs: number) {
      if (disposed || !playing || composedFrames.length <= 1 || !outCtx) return;
      elapsedMs += dtMs;
      const curDelay = composedFrames[currentIndex].delayMs;
      if (elapsedMs >= curDelay) {
        elapsedMs %= curDelay;
        currentIndex = (currentIndex + 1) % composedFrames.length;
        outCtx.clearRect(0, 0, targetW, targetH);
        outCtx.drawImage(composedFrames[currentIndex].canvas, 0, 0);
        colorTex.needsUpdate = true;
      }
    },
    dispose() {
      disposed = true;
      colorTex.dispose();
    },
  };
}
