import * as THREE from 'three';
import { OCCASION_MAP } from './occasions';
import type { OccasionId } from '../types/xmas';

export interface AutoGiftTextureHandle {
  colorTex: THREE.CanvasTexture;
  firstFrameCanvas: HTMLCanvasElement;
  setPlaying: (playing: boolean) => void;
  resetToFirstFrame: () => void;
  update: (dtMs: number) => void;
  dispose: () => void;
}

interface Spark {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  color: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function renderOccasionCenterpiece(
  ctx: CanvasRenderingContext2D,
  occasion: OccasionId,
  w: number,
  h: number,
  t: number,
  accent: string,
  accentSoft: string
) {
  const cx = w * 0.5;
  const cy = h * 0.37;

  if (occasion === 'christmas') {
    // Glowing luxury stylized Christmas tree + Bethlehem Star + twinkling lights
    const aura = ctx.createRadialGradient(cx, cy - 30, 12, cx, cy, 175);
    aura.addColorStop(0, 'rgba(253, 230, 138, 0.38)');
    aura.addColorStop(0.55, 'rgba(212, 175, 55, 0.14)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 175, 0, Math.PI * 2);
    ctx.fill();

    // Tree tiers
    const tiers = [
      { y: cy - 115, w: 96, h: 78 },
      { y: cy - 60, w: 148, h: 92 },
      { y: cy + 5, w: 196, h: 102 },
    ];
    for (const tier of tiers) {
      const grad = ctx.createLinearGradient(cx, tier.y, cx, tier.y + tier.h);
      grad.addColorStop(0, '#1B6B46');
      grad.addColorStop(1, '#0C3522');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, tier.y);
      ctx.lineTo(cx - tier.w * 0.5, tier.y + tier.h);
      ctx.lineTo(cx + tier.w * 0.5, tier.y + tier.h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Trunk
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(cx - 16, cy + 107, 32, 34);

    // Twinkling golden fairy lights
    const lights = [
      [-18, -68], [16, -60], [-36, -15], [4, -22], [38, -10],
      [-56, 46], [-18, 36], [20, 48], [56, 42], [-42, 86], [0, 82], [44, 88],
    ];
    lights.forEach(([ox, oy], idx) => {
      const pulse = 0.45 + 0.55 * (Math.sin(t * 4.2 + idx * 1.1) * 0.5 + 0.5);
      ctx.fillStyle = idx % 3 === 0 ? `rgba(255, 95, 95, ${pulse})` : `rgba(254, 240, 138, ${pulse})`;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, 5 + pulse * 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bethlehem Star topper
    const starGlow = 0.8 + 0.2 * Math.sin(t * 3.5);
    ctx.save();
    ctx.shadowColor = '#FDE047';
    ctx.shadowBlur = 22 * starGlow;
    ctx.fillStyle = '#FEF3C7';
    drawStarShape(ctx, cx, cy - 126, 26 * starGlow, 11 * starGlow, 5);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (occasion === 'birthday') {
    // Stylized golden birthday cake with flickering candle flames
    const cakeX = cx - 95;
    const cakeY = cy + 25;
    // Bottom tier
    const g1 = ctx.createLinearGradient(cakeX, cakeY, cakeX, cakeY + 75);
    g1.addColorStop(0, '#F9A8D4');
    g1.addColorStop(1, '#BE185D');
    ctx.fillStyle = g1;
    drawRoundedRect(ctx, cakeX, cakeY, 190, 75, 16);
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Top tier
    const g2 = ctx.createLinearGradient(cx - 65, cakeY - 56, cx - 65, cakeY);
    g2.addColorStop(0, '#FEF3C7');
    g2.addColorStop(1, '#D4AF37');
    ctx.fillStyle = g2;
    drawRoundedRect(ctx, cx - 65, cakeY - 52, 130, 54, 14);
    ctx.fill();

    // Candles + flickering flames
    [-32, 0, 32].forEach((ox, idx) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx + ox - 5, cakeY - 94, 10, 44);
      const flick = Math.sin(t * 9.5 + idx * 1.9) * 3;
      const flameH = 18 + Math.sin(t * 13 + idx) * 3;
      ctx.save();
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.ellipse(cx + ox + flick * 0.5, cakeY - 104, 7, flameH * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    return;
  }

  if (occasion === 'new_year') {
    // Animated champagne starburst firework rings
    const bursts = [
      { x: cx - 55, y: cy - 35, r: 95, phase: 0 },
      { x: cx + 65, y: cy + 15, r: 80, phase: 0.48 },
      { x: cx, y: cy - 85, r: 105, phase: 0.72 },
    ];
    for (const b of bursts) {
      const p = (t * 0.55 + b.phase) % 1;
      const rad = p * b.r;
      const alpha = Math.max(0, 1 - p);
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI * 2) / 14 + p * 0.25;
        const px = b.x + Math.cos(a) * rad;
        const py = b.y + Math.sin(a) * rad;
        ctx.fillStyle = i % 2 === 0
          ? `rgba(254, 243, 199, ${alpha})`
          : `rgba(245, 158, 11, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, 3.5 + (1 - p) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(253, 230, 138, ${alpha * 0.35})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }

  if (occasion === 'eid') {
    // Glowing crescent moon + hanging brass lantern aura
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.4);
    const aura = ctx.createRadialGradient(cx, cy - 10, 18, cx, cy - 10, 155 * pulse);
    aura.addColorStop(0, 'rgba(254, 243, 199, 0.4)');
    aura.addColorStop(0.6, 'rgba(212, 175, 55, 0.12)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 155 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Crescent
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(cx - 8, cy - 28, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B352D';
    ctx.beginPath();
    ctx.arc(cx + 18, cy - 38, 60, 0, Math.PI * 2);
    ctx.fill();

    // Hanging lantern
    const sway = Math.sin(t * 1.4) * 6;
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 72, cy - 125);
    ctx.lineTo(cx + 72 + sway, cy - 38);
    ctx.stroke();
    ctx.fillStyle = '#D4AF37';
    drawRoundedRect(ctx, cx + 56 + sway, cy - 38, 32, 48, 8);
    ctx.fill();
    ctx.fillStyle = `rgba(254, 240, 138, ${0.7 + 0.3 * Math.sin(t * 5)})`;
    ctx.fillRect(cx + 63 + sway, cy - 28, 18, 28);
    return;
  }

  if (occasion === 'good_friday' || occasion === 'easter_sunday') {
    // Warm radiant cross / sunrise glow
    const pulse = 0.88 + 0.12 * Math.sin(t * 2.2);
    const sun = ctx.createRadialGradient(cx, cy - 10, 20, cx, cy - 10, 175 * pulse);
    sun.addColorStop(0, 'rgba(254, 243, 199, 0.5)');
    sun.addColorStop(0.5, 'rgba(212, 175, 55, 0.18)');
    sun.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 175 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.shadowColor = '#FDE68A';
    ctx.shadowBlur = 24;
    ctx.fillStyle = accentSoft;
    ctx.fillRect(cx - 12, cy - 110, 24, 200);
    ctx.fillRect(cx - 64, cy - 60, 128, 22);
    ctx.restore();
    return;
  }

  if (
    occasion === 'republic_day' ||
    occasion === 'independence_day' ||
    occasion === 'nagaland_statehood_day'
  ) {
    // Festive celebratory crest with gentle waving light ribbons
    const ribbonColors =
      occasion === 'nagaland_statehood_day'
        ? ['#DC2626', '#FDE047', '#FFFFFF']
        : ['#FF9933', '#FFFFFF', '#22C55E'];

    ribbonColors.forEach((col, idx) => {
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 10;
      ctx.beginPath();
      const baseY = cy - 45 + idx * 42;
      for (let x = 90; x <= w - 90; x += 24) {
        const y = baseY + Math.sin(x * 0.018 + t * 2.4 + idx) * 14;
        if (x === 90) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Golden crest star
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 22;
    ctx.fillStyle = accentSoft;
    drawStarShape(ctx, cx, cy, 44, 19, 8);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Father's Day, Mother's Day, Friendship Day, Children's Day
  const cfg = OCCASION_MAP[occasion] || OCCASION_MAP.christmas;
  const pulse = 0.9 + 0.1 * Math.sin(t * 2.5);
  const aura = ctx.createRadialGradient(cx, cy, 18, cx, cy, 150 * pulse);
  aura.addColorStop(0, `${accentSoft}4D`);
  aura.addColorStop(0.6, `${accent}1A`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 150 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `${accent}CC`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 98 * pulse, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '104px "Segoe UI Emoji", "Apple Color Emoji", Georgia, serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(cfg.emblem, cx, cy + 6);
}

/**
 * Generates an animated 540x960 THREE.CanvasTexture for 4D Greet when no
 * photo or GIF is uploaded (0 KB Firestore storage).
 */
export function createAutoGiftTexture(
  occasion: OccasionId,
  recipientName?: string,
  ownerName?: string
): AutoGiftTextureHandle {
  const cfg = OCCASION_MAP[occasion] || OCCASION_MAP.christmas;
  const w = 540;
  const h = 960;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const firstFrameCanvas = document.createElement('canvas');
  firstFrameCanvas.width = w;
  firstFrameCanvas.height = h;
  const firstCtx = firstFrameCanvas.getContext('2d');

  const sparks: Spark[] = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 97) % w,
    y: (i * 151) % h,
    r: 1.8 + (i % 4) * 1.1,
    speed: 24 + (i % 5) * 12,
    phase: i * 0.7,
    color: i % 2 === 0 ? cfg.accentSoft : cfg.accent,
  }));

  const drawFrame = (t: number) => {
    if (!ctx) return;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, cfg.bgTop);
    bg.addColorStop(0.48, cfg.bgMid);
    bg.addColorStop(1, cfg.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle animated shimmer sweep
    const sweepX = Math.sin(t * 0.6) * w * 0.45 + w * 0.5;
    const sweep = ctx.createLinearGradient(sweepX - 120, 0, sweepX + 120, h);
    sweep.addColorStop(0, 'rgba(255,255,255,0)');
    sweep.addColorStop(0.5, 'rgba(254, 243, 199, 0.08)');
    sweep.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, w, h);

    // Hairline gold border
    ctx.strokeStyle = `${cfg.accent}AA`;
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 36, w - 52, h - 72);
    ctx.strokeStyle = `${cfg.accentSoft}38`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(38, 48, w - 76, h - 96);

    // Drifting sparks / snow
    for (const s of sparks) {
      const sy =
        cfg.particleTheme === 'embers'
          ? ((s.y - t * s.speed) % h + h) % h
          : (s.y + t * s.speed) % h;
      const sx = s.x + Math.sin(t * 1.4 + s.phase) * 14;
      const alpha = 0.35 + 0.5 * (Math.sin(t * 3 + s.phase) * 0.5 + 0.5);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = cfg.accentSoft;
    ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HORNBILL AI STUDIO', w * 0.5, 96);

    // Animated Centerpiece
    renderOccasionCenterpiece(ctx, occasion, w, h, t, cfg.accent, cfg.accentSoft);

    // Title
    ctx.save();
    ctx.fillStyle = cfg.accentSoft;
    ctx.shadowColor = `${cfg.accent}99`;
    ctx.shadowBlur = 18;
    ctx.font = '700 46px Georgia, "Times New Roman", serif';
    const words = cfg.title.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(test).width > w - 104 && cur) {
        lines.push(cur);
        cur = word;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    let y = h * 0.62;
    for (const line of lines) {
      ctx.fillText(line, w * 0.5, y);
      y += 56;
    }
    ctx.restore();

    // Subtitle
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(cfg.subtitle, w * 0.5, y + 18);

    // Personalized For / From footer
    const to = recipientName?.trim();
    const from = ownerName?.trim() || 'Friend';
    ctx.strokeStyle = `${cfg.accent}88`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h - 148);
    ctx.lineTo(w * 0.72, h - 148);
    ctx.stroke();

    if (to) {
      ctx.fillStyle = cfg.accentSoft;
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`For ${to}`, w * 0.5, h - 108);
      ctx.fillStyle = cfg.accent;
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`From ${from}`, w * 0.5, h - 76);
    } else {
      ctx.fillStyle = cfg.accentSoft;
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`From ${from}`, w * 0.5, h - 94);
    }
  };

  // Render initial Frame 1 immediately
  drawFrame(0);
  if (firstCtx) {
    firstCtx.drawImage(canvas, 0, 0);
  }

  const colorTex = new THREE.CanvasTexture(canvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.needsUpdate = true;

  let playing = true;
  let disposed = false;
  let elapsedMs = 0;
  let frameAccumMs = 0;
  const FRAME_INTERVAL_MS = 45; // ~22 FPS

  return {
    colorTex,
    firstFrameCanvas,
    setPlaying(next: boolean) {
      playing = next;
    },
    resetToFirstFrame() {
      elapsedMs = 0;
      frameAccumMs = 0;
      drawFrame(0);
      colorTex.needsUpdate = true;
    },
    update(dtMs: number) {
      if (disposed || !playing) return;
      elapsedMs += dtMs;
      frameAccumMs += dtMs;
      if (frameAccumMs >= FRAME_INTERVAL_MS) {
        frameAccumMs %= FRAME_INTERVAL_MS;
        drawFrame(elapsedMs * 0.001);
        colorTex.needsUpdate = true;
      }
    },
    dispose() {
      disposed = true;
      colorTex.dispose();
    },
  };
}
