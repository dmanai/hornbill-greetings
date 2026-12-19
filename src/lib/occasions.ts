import type { OccasionId, XmasMode } from '../types/xmas';

export type ParticleTheme = 'snow' | 'confetti' | 'embers';

export interface OccasionConfig {
  id: OccasionId;
  label: string;
  title: string;
  subtitle: string;
  emblem: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  accent: string;
  accentSoft: string;
  particleTheme: ParticleTheme;
}

export const OCCASIONS: OccasionConfig[] = [
  {
    id: 'christmas',
    label: 'Christmas',
    title: 'Merry Christmas',
    subtitle: 'Peace • Joy • Blessings',
    emblem: '🎄',
    bgTop: '#0B1D14',
    bgMid: '#1C1610',
    bgBottom: '#0D0A08',
    accent: '#D4AF37',
    accentSoft: '#FDE68A',
    particleTheme: 'snow',
  },
  {
    id: 'new_year',
    label: 'Happy New Year',
    title: 'Happy New Year',
    subtitle: 'New Hope • New Beginnings',
    emblem: '🎆',
    bgTop: '#090D1F',
    bgMid: '#1D1833',
    bgBottom: '#0A0812',
    accent: '#F59E0B',
    accentSoft: '#FEF3C7',
    particleTheme: 'confetti',
  },
  {
    id: 'birthday',
    label: 'Birthday',
    title: 'Happy Birthday',
    subtitle: 'Wishing You Joy & Good Health',
    emblem: '🎂',
    bgTop: '#291221',
    bgMid: '#3B1928',
    bgBottom: '#130B12',
    accent: '#F472B6',
    accentSoft: '#FDE68A',
    particleTheme: 'confetti',
  },
  {
    id: 'republic_day',
    label: 'Republic Day',
    title: 'Happy Republic Day',
    subtitle: 'Unity • Pride • Integrity',
    emblem: '🇮🇳',
    bgTop: '#3A1E0A',
    bgMid: '#141A2B',
    bgBottom: '#0A2616',
    accent: '#FF9933',
    accentSoft: '#FFFFFF',
    particleTheme: 'confetti',
  },
  {
    id: 'independence_day',
    label: 'Independence Day',
    title: 'Happy Independence Day',
    subtitle: 'Freedom • Courage • Honor',
    emblem: '🕊️',
    bgTop: '#3B2009',
    bgMid: '#122138',
    bgBottom: '#0B2D19',
    accent: '#22C55E',
    accentSoft: '#FF9933',
    particleTheme: 'confetti',
  },
  {
    id: 'nagaland_statehood_day',
    label: 'Nagaland Statehood Day',
    title: 'Nagaland Statehood Day',
    subtitle: 'Land of Festivals • Unity',
    emblem: '✦',
    bgTop: '#2E0F0F',
    bgMid: '#1D1410',
    bgBottom: '#0C0A09',
    accent: '#DC2626',
    accentSoft: '#FDE047',
    particleTheme: 'embers',
  },
  {
    id: 'eid',
    label: 'Eid',
    title: 'Eid Mubarak',
    subtitle: 'Peace • Mercy • Prosperity',
    emblem: '🌙',
    bgTop: '#062620',
    bgMid: '#0D3B32',
    bgBottom: '#071412',
    accent: '#D4AF37',
    accentSoft: '#FEF3C7',
    particleTheme: 'embers',
  },
  {
    id: 'good_friday',
    label: 'Good Friday',
    title: 'Good Friday',
    subtitle: 'Grace • Reflection • Hope',
    emblem: '✝',
    bgTop: '#1A131C',
    bgMid: '#241B22',
    bgBottom: '#0C090C',
    accent: '#C9A25B',
    accentSoft: '#E7D8BE',
    particleTheme: 'embers',
  },
  {
    id: 'easter_sunday',
    label: 'Easter Sunday',
    title: 'Happy Easter',
    subtitle: 'He Is Risen • New Life',
    emblem: '✨',
    bgTop: '#1E293B',
    bgMid: '#312E59',
    bgBottom: '#171525',
    accent: '#FDE047',
    accentSoft: '#FFFBEB',
    particleTheme: 'snow',
  },
  {
    id: 'fathers_day',
    label: "Father's Day",
    title: "Happy Father's Day",
    subtitle: 'Strength • Guidance • Love',
    emblem: '🏆',
    bgTop: '#0F1C2E',
    bgMid: '#1E2D42',
    bgBottom: '#0A1019',
    accent: '#D4AF37',
    accentSoft: '#BFDBFE',
    particleTheme: 'embers',
  },
  {
    id: 'mothers_day',
    label: "Mother's Day",
    title: "Happy Mother's Day",
    subtitle: 'With Endless Love & Gratitude',
    emblem: '💐',
    bgTop: '#331522',
    bgMid: '#4A1F31',
    bgBottom: '#160A10',
    accent: '#F9A8D4',
    accentSoft: '#FEF3C7',
    particleTheme: 'snow',
  },
  {
    id: 'friendship_day',
    label: 'Friendship Day',
    title: 'Happy Friendship Day',
    subtitle: 'Laughter • Memories • Trust',
    emblem: '🤝',
    bgTop: '#122238',
    bgMid: '#283254',
    bgBottom: '#101424',
    accent: '#FBBF24',
    accentSoft: '#A5F3FC',
    particleTheme: 'confetti',
  },
  {
    id: 'childrens_day',
    label: "Children's Day",
    title: "Happy Children's Day",
    subtitle: 'Wonder • Dreams • Smiles',
    emblem: '🎈',
    bgTop: '#0E243B',
    bgMid: '#262147',
    bgBottom: '#121024',
    accent: '#38BDF8',
    accentSoft: '#FDE047',
    particleTheme: 'confetti',
  },
];

export const OCCASION_MAP: Record<OccasionId, OccasionConfig> = OCCASIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<OccasionId, OccasionConfig>
);

export function getDefaultOccasionImageUrl(occasion: OccasionId, mode: XmasMode): string | null {
  if (occasion === 'christmas') {
    return mode === 'nativity' ? '/xmas/birth-of-jesus.jpg' : '/xmas/royal-tree.jpg';
  }
  return null;
}

export function createOccasionCanvas(
  occasionId: OccasionId,
  ownerName?: string
): HTMLCanvasElement {
  const cfg = OCCASION_MAP[occasionId] || OCCASIONS[0];
  const w = 720;
  const h = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Rich vertical gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, cfg.bgTop);
  bg.addColorStop(0.48, cfg.bgMid);
  bg.addColorStop(1, cfg.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Warm center spotlight for strong 3D depth relief
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.44, 40, w * 0.5, h * 0.44, w * 0.62);
  glow.addColorStop(0, `${cfg.accent}55`);
  glow.addColorStop(0.55, `${cfg.accent}18`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Double hairline luxury border
  ctx.strokeStyle = `${cfg.accent}99`;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 48, w - 72, h - 96);
  ctx.strokeStyle = `${cfg.accentSoft}44`;
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 64, w - 104, h - 128);

  // Top label
  ctx.textAlign = 'center';
  ctx.fillStyle = cfg.accentSoft;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HORNBILL AI STUDIO', w * 0.5, 132);

  // Decorative emblem circle
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.34, 128, 0, Math.PI * 2);
  const circleGrad = ctx.createRadialGradient(w * 0.5, h * 0.32, 16, w * 0.5, h * 0.34, 128);
  circleGrad.addColorStop(0, `${cfg.accentSoft}38`);
  circleGrad.addColorStop(1, `${cfg.accent}14`);
  ctx.fillStyle = circleGrad;
  ctx.fill();
  ctx.strokeStyle = `${cfg.accent}BB`;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Emblem
  ctx.textBaseline = 'middle';
  ctx.font = '128px "Segoe UI Emoji", "Apple Color Emoji", Georgia, serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(cfg.emblem, w * 0.5, h * 0.345);

  // Main Title (word wrap cleanly)
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = cfg.accentSoft;
  ctx.shadowColor = `${cfg.accent}99`;
  ctx.shadowBlur = 26;
  ctx.font = '700 66px Georgia, "Times New Roman", serif';
  const words = cfg.title.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > w - 140 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  let titleY = h * 0.58;
  for (const line of lines) {
    ctx.fillText(line, w * 0.5, titleY);
    titleY += 78;
  }

  ctx.shadowBlur = 0;
  // Divider line
  ctx.strokeStyle = `${cfg.accent}CC`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.32, titleY - 26);
  ctx.lineTo(w * 0.68, titleY - 26);
  ctx.stroke();

  // Subtitle
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(cfg.subtitle, w * 0.5, titleY + 34);

  // Attribution
  const fromLabel = ownerName && ownerName.trim() ? `From ${ownerName.trim()}` : '4D Interactive Keepsake';
  ctx.fillStyle = cfg.accent;
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fromLabel, w * 0.5, h - 126);

  return canvas;
}
