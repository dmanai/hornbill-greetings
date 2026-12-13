import { useState } from 'react';
import { THEMES } from '../config/themes';
import type { GreetingDocument } from '../types/greeting';
import { ThemeArtwork } from './ThemeArtwork';

interface FlashCardIntroProps {
  greeting: GreetingDocument;
  onReveal: () => void;
}

export function FlashCardIntro({ greeting, onReveal }: FlashCardIntroProps) {
  const [flipping, setFlipping] = useState(false);
  const theme = THEMES[greeting.themeId] || THEMES.newyear;
  const isMemorial = Boolean(theme.isMemorial);

  const handleOpen = () => {
    if (flipping) return;
    setFlipping(true);
    window.setTimeout(() => {
      onReveal();
    }, 520);
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#FAF7F2] flex flex-col items-center justify-center px-4 py-6 overflow-hidden">
      {/* Subtle Gold Sparkles for Festive Themes ONLY (Zero sparkles for RIP) */}
      {!isMemorial && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <span
            className="absolute top-[14%] left-[18%] w-2.5 h-2.5 rounded-full bg-[#D97706] animate-sparkle"
            style={{ animationDelay: '0s' }}
          />
          <span
            className="absolute top-[22%] right-[16%] w-2 h-2 rounded-full bg-[#D97706] animate-sparkle"
            style={{ animationDelay: '0.8s' }}
          />
          <span
            className="absolute bottom-[24%] left-[14%] w-2 h-2 rounded-full bg-[#B45309] animate-sparkle"
            style={{ animationDelay: '1.4s' }}
          />
          <span
            className="absolute bottom-[18%] right-[20%] w-2.5 h-2.5 rounded-full bg-[#D97706] animate-sparkle"
            style={{ animationDelay: '0.5s' }}
          />
        </div>
      )}

      <div className="w-full max-w-md mx-auto perspective-1200">
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpen}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpen();
            }
          }}
          aria-label={`${greeting.title}. ${theme.introButtonText}`}
          className={`w-full max-w-full overflow-hidden rounded-3xl border-2 shadow-xl cursor-pointer select-none preserve-3d transition-all duration-500 ${
            flipping
              ? 'rotate-y-180 opacity-0 scale-95'
              : isMemorial
              ? 'animate-calm-fade'
              : 'animate-float-tilt'
          }`}
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
          }}
        >
          <div
            className="h-2.5 w-full"
            style={{
              background: `linear-gradient(90deg, ${theme.primaryColor}, ${theme.secondaryColor})`,
            }}
          />

          <div className="px-6 py-10 text-center space-y-6">
            <ThemeArtwork themeId={greeting.themeId} className="w-full h-14" />

            <div className="space-y-2">
              <p
                className="text-sm font-semibold tracking-wide uppercase"
                style={{ color: theme.primaryColor }}
              >
                {isMemorial ? greeting.recipientName : `For ${greeting.recipientName}`}
              </p>
              <h1 className="font-display text-3xl font-bold text-[#1C1917] leading-tight break-words">
                {greeting.title || theme.defaultTitle}
              </h1>
              <p className="text-base text-[#57534E] font-medium pt-1">
                {theme.senderPrefix}{' '}
                <span className="font-semibold text-[#1C1917]">{greeting.senderName}</span>
              </p>
            </div>

            <div className="pt-2">
              <span
                className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl text-base font-semibold text-[#FAF7F2] shadow-sm"
                style={{ backgroundColor: theme.primaryColor }}
              >
                {theme.introButtonText}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
