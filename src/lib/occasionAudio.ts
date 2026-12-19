import type { OccasionId } from '../types/xmas';

let musicEl: HTMLAudioElement | null = null;

/**
 * Clean, warm music-box audio player using /audio/music-box.mp3.
 * Fails silently if the file is missing (404) or autoplay is blocked.
 * Zero robotic speechSynthesis, zero harsh Web Audio beeps.
 */
export function playOccasionGreeting(
  _occasion?: OccasionId,
  _recipientName?: string,
  _ownerName?: string
): void {
  stopOccasionAudio();
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;

  try {
    const audio = new Audio('/audio/music-box.mp3');
    audio.volume = 0.35;
    audio.loop = true;
    musicEl = audio;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Silently ignore missing file (404) or browser autoplay block
      });
    }
  } catch {
    // Fail silently
  }
}

export function stopOccasionAudio(): void {
  if (musicEl) {
    try {
      musicEl.pause();
      musicEl.currentTime = 0;
    } catch {
      // Ignore safely
    }
    musicEl = null;
  }
}
