import React from 'react';
import { THEMES } from '../config/themes';
import type { CustomThemeStyle, StudioMode, ThemeId } from '../types/greeting';
import { ThemeArtwork } from './ThemeArtwork';

export interface GreetingCardPreviewProps {
  mode: StudioMode | 'quickMaker' | 'upload916' | 'upload';
  themeId: ThemeId;
  recipientName: string;
  title: string;
  message: string;
  senderName: string;
  imageDataUrl?: string | null;
  customTheme?: CustomThemeStyle;
  badgeLabelOverride?: string;
  senderPrefixOverride?: string;
  showBadges?: boolean;
  onUploadClick?: () => void;
}

export const GreetingCardPreview: React.FC<GreetingCardPreviewProps> = ({
  mode,
  themeId,
  recipientName,
  title,
  message,
  senderName,
  imageDataUrl,
  customTheme,
  badgeLabelOverride,
  senderPrefixOverride,
  showBadges = true,
  onUploadClick,
}) => {
  const baseTheme = THEMES[themeId] || THEMES.christmas;
  const theme =
    themeId === 'custom' && customTheme
      ? {
          ...baseTheme,
          label: badgeLabelOverride || customTheme.badgeText.trim() || 'Special Day',
          senderPrefix: senderPrefixOverride || baseTheme.senderPrefix,
          primaryColor: customTheme.accentColor,
          secondaryColor: customTheme.accentColor,
          cardBg: customTheme.bgTint,
          cardBorder: customTheme.accentColor,
          badgeBg: `${customTheme.accentColor}1A`,
          badgeText: customTheme.accentColor,
        }
      : {
          ...baseTheme,
          label: badgeLabelOverride || baseTheme.label,
          senderPrefix: senderPrefixOverride || baseTheme.senderPrefix,
        };
  const isUploadMode = mode === 'card916' || mode === 'upload916' || mode === 'upload';

  const cardElement = (() => {
    // MODE 1: Full 9:16 Uploaded Poster Card
    if (isUploadMode) {
      const hasCaption = Boolean(
        recipientName?.trim() || message?.trim() || senderName?.trim()
      );

      return (
        <article
          className="mx-auto flex w-full max-w-[360px] flex-col overflow-hidden rounded-3xl shadow-lg aspect-[9/16]"
          style={{
            backgroundColor: theme.cardBg,
            border: `3px solid ${theme.cardBorder}`,
          }}
        >
          <div className="relative flex-1 w-full overflow-hidden bg-[#F3ECE1]">
            {imageDataUrl ? (
              <img
                src={imageDataUrl}
                alt="Personalised 9:16 Greeting Card"
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                role={onUploadClick ? 'button' : undefined}
                tabIndex={onUploadClick ? 0 : undefined}
                onClick={onUploadClick}
                onKeyDown={(e) => {
                  if (onUploadClick && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onUploadClick();
                  }
                }}
                className={`flex h-full w-full flex-col items-center justify-center p-6 text-center ${
                  onUploadClick ? 'cursor-pointer hover:bg-[#EFE9DF]/70 transition-colors' : ''
                }`}
              >
                <div
                  className="mb-4 flex h-16 w-24 items-center justify-center rounded-2xl border px-2"
                  style={{
                    backgroundColor: theme.badgeBg,
                    borderColor: theme.cardBorder,
                  }}
                >
                  <ThemeArtwork themeId={theme.id} className="w-full h-10" />
                </div>
                <p className="text-lg font-extrabold text-[#1C1917]">
                  9:16 {theme.label} Card
                </p>
                <p className="mt-1.5 text-sm text-[#574B44]">
                  {onUploadClick
                    ? 'Tap here or use "Choose 9:16 Card Image" below to upload.'
                    : 'Upload your vertical 9:16 card image to preview it full-screen.'}
                </p>
              </div>
            )}
          </div>

          {hasCaption && (
            <div
              className="shrink-0 border-t px-5 py-4 space-y-1 text-center"
              style={{
                backgroundColor: theme.cardBg,
                borderColor: `${theme.cardBorder}33`,
              }}
            >
              {recipientName?.trim() && (
                <p
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: theme.primaryColor }}
                >
                  {recipientName.trim() === 'Hi!'
                    ? 'Hi!'
                    : `${theme.isMemorial ? 'In Loving Memory Of ' : 'For '}${recipientName.trim()}`}
                </p>
              )}
              {message?.trim() && (
                <p className="text-sm text-[#2C221E] leading-snug line-clamp-3 whitespace-pre-line">
                  {message.trim()}
                </p>
              )}
              {senderName?.trim() && (
                <p className="pt-1 text-xs font-bold text-[#1C1917]">
                  — {senderName.trim()}
                </p>
              )}
            </div>
          )}
        </article>
      );
    }

    // MODE 2: True Full 9:16 Quick Card Maker
    const displayRecipient =
      recipientName?.trim() || (theme.isMemorial ? 'Beloved Soul' : 'Dear Friend');
    const displayTitle = title?.trim() || theme.defaultTitle;
    const displayMessage = message?.trim() || theme.defaultMessage;
    const displaySender = senderName?.trim() || 'Our Family';

    return (
      <article
        className="mx-auto flex w-full max-w-[360px] flex-col justify-between rounded-3xl p-4 shadow-lg min-h-[540px]"
        style={{
          backgroundColor: theme.cardBg,
          border: `3px solid ${theme.cardBorder}`,
        }}
      >
        {/* Inner Double-Border Frame */}
        <div
          className="flex flex-1 w-full flex-col justify-between rounded-2xl px-5 py-6 pb-7 text-center"
          style={{
            border: `1.5px solid ${theme.secondaryColor}55`,
            background: `linear-gradient(180deg, ${theme.cardBg} 0%, ${theme.cardBg} 100%)`,
          }}
        >
          {/* Top Ornament & Theme Pill */}
          <div className="flex flex-col items-center space-y-2.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider"
              style={{
                backgroundColor: theme.badgeBg,
                color: theme.badgeText,
              }}
            >
              {theme.label}
            </span>
            <div className="w-full flex justify-center">
              <ThemeArtwork themeId={theme.id} className="w-full h-12" />
            </div>
          </div>

          {/* Center Photo (Optional) + Recipient + Headline + Message Box */}
          <div className="my-auto flex flex-col items-center justify-center space-y-3.5 py-2">
            {imageDataUrl && (
              <div
                className="h-36 w-36 overflow-hidden rounded-2xl border-2 shadow-sm"
                style={{ borderColor: theme.cardBorder }}
              >
                <img
                  src={imageDataUrl}
                  alt="Greeting Photo"
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <p
              className="text-xs font-extrabold uppercase tracking-widest"
              style={{ color: theme.primaryColor }}
            >
              {displayRecipient === 'Hi!'
                ? 'Hi!'
                : theme.isMemorial
                  ? `In Loving Memory Of ${displayRecipient}`
                  : `For ${displayRecipient}`}
            </p>

            <h2 className="text-3xl font-extrabold tracking-tight text-[#1C1917] leading-tight break-words">
              {displayTitle}
            </h2>

            <div
              className="w-full rounded-2xl px-4 py-4"
              style={{
                backgroundColor: 'rgba(255, 253, 249, 0.85)',
                border: `1px solid ${theme.cardBorder}28`,
              }}
            >
              <p className="text-sm sm:text-base font-medium text-[#2C221E] leading-relaxed whitespace-pre-line break-words">
                {displayMessage}
              </p>
            </div>
          </div>

          {/* Bottom Signature + Quiet Footer */}
          <div
            className="pt-4 mt-2 border-t space-y-1.5"
            style={{ borderColor: `${theme.cardBorder}30` }}
          >
            <p className="text-xs font-semibold text-[#786B63]">
              {theme.senderPrefix || `${theme.label} Greeting from`}
            </p>
            <p className="text-base font-extrabold text-[#1C1917] break-words">
              {displaySender}
            </p>
            <p className="pt-1 text-[10px] font-medium text-[#78716C]">
              Free on Hornbill AI Studio • sky.hornbillaistudio.in
            </p>
          </div>
        </div>
      </article>
    );
  })();

  return (
    <div className="w-full max-w-full">
      {showBadges && (
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#F3ECE1] text-[#2C221E] border border-[#E8E2D9]">
            Live Preview
          </span>
        </div>
      )}
      {cardElement}
    </div>
  );
};
