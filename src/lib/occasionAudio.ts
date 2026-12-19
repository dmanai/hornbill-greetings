import { OCCASION_MAP } from './occasions';
import type { OccasionId } from '../types/xmas';

let audioCtx: AudioContext | null = null;
let activeNodes: Array<{ stop: () => void }> = [];

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function stopOccasionAudio(): void {
  for (const node of activeNodes) {
    try {
      node.stop();
    } catch {
      // Already stopped
    }
  }
  activeNodes = [];

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore safely
    }
  }
}

function scheduleNote(
  ctx: AudioContext,
  freq: number,
  startSec: number,
  durSec: number,
  volume = 0.08
) {
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startSec);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, startSec);

  gain.gain.setValueAtTime(0.0001, startSec);
  gain.gain.exponentialRampToValueAtTime(volume, startSec + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startSec + durSec);

  osc.connect(gain);
  const hGain = ctx.createGain();
  hGain.gain.setValueAtTime(volume * 0.22, startSec);
  hGain.gain.exponentialRampToValueAtTime(0.0001, startSec + durSec * 0.6);
  harmonic.connect(hGain);
  hGain.connect(ctx.destination);
  gain.connect(ctx.destination);

  osc.start(startSec);
  harmonic.start(startSec);
  osc.stop(startSec + durSec + 0.04);
  harmonic.stop(startSec + durSec + 0.04);

  activeNodes.push(osc, harmonic);
}

// Note frequency map (music-box range)
const N = {
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
};

function getMelodyForOccasion(occasion: OccasionId): Array<[number, number]> {
  if (occasion === 'christmas') {
    // "We Wish You a Merry Christmas" (opening phrase)
    return [
      [N.G4, 0.34],
      [N.C5, 0.34],
      [N.C5, 0.18],
      [N.D5, 0.18],
      [N.C5, 0.18],
      [N.B4, 0.18],
      [N.A4, 0.34],
      [N.A4, 0.34],
      [N.D5, 0.34],
      [N.D5, 0.18],
      [N.E5, 0.18],
      [N.D5, 0.18],
      [N.C5, 0.18],
      [N.B4, 0.34],
      [N.G4, 0.34],
      [N.E5, 0.34],
      [N.E5, 0.18],
      [N.F5, 0.18],
      [N.E5, 0.18],
      [N.D5, 0.18],
      [N.C5, 0.34],
      [N.A4, 0.34],
      [N.G4, 0.22],
      [N.A4, 0.34],
      [N.D5, 0.34],
      [N.B4, 0.34],
      [N.C5, 0.72],
    ];
  }

  if (occasion === 'birthday') {
    // "Happy Birthday to You"
    return [
      [N.G4, 0.22],
      [N.G4, 0.18],
      [N.A4, 0.38],
      [N.G4, 0.38],
      [N.C5, 0.38],
      [N.B4, 0.65],
      [N.G4, 0.22],
      [N.G4, 0.18],
      [N.A4, 0.38],
      [N.G4, 0.38],
      [N.D5, 0.38],
      [N.C5, 0.65],
      [N.G4, 0.22],
      [N.G4, 0.18],
      [N.G5, 0.38],
      [N.E5, 0.38],
      [N.C5, 0.38],
      [N.B4, 0.38],
      [N.A4, 0.56],
      [N.F5, 0.22],
      [N.F5, 0.18],
      [N.E5, 0.38],
      [N.C5, 0.38],
      [N.D5, 0.38],
      [N.C5, 0.78],
    ];
  }

  if (occasion === 'new_year') {
    // Celebratory chime fanfare
    return [
      [N.C5, 0.2],
      [N.E5, 0.2],
      [N.G5, 0.2],
      [N.C6, 0.45],
      [N.G5, 0.22],
      [N.A5, 0.22],
      [N.B5, 0.22],
      [N.C6, 0.85],
    ];
  }

  // Warm occasion-matched chime chord progression
  return [
    [N.C5, 0.28],
    [N.E5, 0.28],
    [N.G5, 0.38],
    [N.D5, 0.28],
    [N.Fs5, 0.28],
    [N.A5, 0.38],
    [N.E5, 0.28],
    [N.G5, 0.28],
    [N.C6, 0.8],
  ];
}

function buildSpokenGreeting(
  occasion: OccasionId,
  recipientName?: string,
  ownerName?: string
): string {
  const to = recipientName?.trim();
  const from = ownerName?.trim() || 'your friend';
  const cfg = OCCASION_MAP[occasion] || OCCASION_MAP.christmas;

  if (occasion === 'christmas') {
    return to
      ? `Merry Christmas ${to}! Warm wishes from ${from}.`
      : `Merry Christmas! Warm wishes from ${from}.`;
  }
  if (occasion === 'birthday') {
    return to
      ? `Happy Birthday ${to}! Wishing you a wonderful day, from ${from}.`
      : `Happy Birthday! Wishing you a wonderful day, from ${from}.`;
  }
  if (occasion === 'new_year') {
    return to
      ? `Happy New Year ${to}! Wishing you joy and success, from ${from}.`
      : `Happy New Year! Wishing you joy and success, from ${from}.`;
  }

  return to
    ? `${cfg.title} ${to}! Warm wishes from ${from}.`
    : `${cfg.title}! Warm wishes from ${from}.`;
}

/**
 * Plays a warm Web Audio music-box melody layered with a personalized
 * Web Speech API greeting calling out the occasion and recipient/sender names.
 */
export function playOccasionGreeting(
  occasion: OccasionId,
  recipientName?: string,
  ownerName?: string
): void {
  stopOccasionAudio();

  const ctx = getCtx();
  if (ctx) {
    const melody = getMelodyForOccasion(occasion);
    let cursor = ctx.currentTime + 0.04;
    for (const [freq, dur] of melody) {
      scheduleNote(ctx, freq, cursor, dur * 1.45, 0.07);
      cursor += dur;
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const text = buildSpokenGreeting(occasion, recipientName, ownerName);
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.94;
      utter.pitch = 1.04;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Safely no-op if speechSynthesis fails
    }
  }
}
