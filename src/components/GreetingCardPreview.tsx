import React from 'react';
import { THEMES } from '../config/themes';
import type { ThemeId } from '../types/greeting';
import { ThemeArtwork } from './ThemeArtwork';

export interface GreetingCardPreviewProps {
  mode: string;
  themeId: ThemeId;
  recipient: string;
  title: string;
  message: string;
  sender: string;
  imageDataUrl?: string | null;
}

export const GreetingCardPreview: React.FC<GreetingCardPreviewProps> = ({
  mode,
  themeId,
  recipient,
  title,
  message,
  sender,
  imageDataUrl
}) => {
  const theme = THEMES[themeId] || THEMES.christmas;

  // MODE 1: Full 9:16 Uploaded Poster Card
  if (mode === 'upload' || mode === 'upload916') {
    const hasCaption = Boolean(recipient?.trim() || message?.trim() || sender?.trim());

    return (
      <article
        className="mx-auto flex w-full max-w-[360px] flex-col overflow-hidden rounded-3xl shadow-lg aspect-[9/16]"
        style={{
          backgroundColor: theme.cardBg,
          border: `3px solid ${theme.borderColor}`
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
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
              <div
                className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border"
                style={{
                  backgroundColor: theme.badgeBg,
                  borderColor: theme.borderColor,
                  color: theme.accentColor
                }}
              >
                <ThemeArtwork themeId={theme.id} />
              </div>
              <p className="text-lg font-extrabold text-[#1C1917]">9:16 {theme.label} Card</p>
              <p className="mt-1.5 text-sm text-[#574B44]">
                Upload your vertical 9:16 card image to preview it full-screen.
              </p>
            </div>
          )}
        </div>

        {hasCaption && (
          <div
            className="shrink-0 border-t px-5 py-4 space-y-1 text-center"
            style={{
              backgroundColor: theme.cardBg,
              borderColor: `${theme.borderColor}33`
            }}
          >
            {recipient?.trim() && (
              <p
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: theme.accentColor }}
              >
                {theme.isRip ? 'In Loving Memory Of ' : 'For '}
                {recipient.trim()}
              </p>
            )}
            {message?.trim() && (
              <p className="text-sm text-[#2C221E] leading-snug line-clamp-3 whitespace-pre-line">
                {message.trim()}
              </p>
            )}
            {sender?.trim() && (
              <p className="pt-1 text-xs font-bold text-[#1C1917]">â€” {sender.trim()}</p>
            )}
          </div>
        )}
      </article>
    );
  }

  // MODE 2: True Full 9:16 Quick Card Maker
  const displayRecipient =
    recipient?.trim() || (theme.isRip ? 'Beloved Soul' : 'Dear Friend');
  const displayTitle = title?.trim() || theme.defaultTitle;
  const displayMessage = message?.trim() || theme.defaultMessage;
  const displaySender = sender?.trim() || 'Our Family';

  return (
    <article
      className="mx-auto flex w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-3xl p-4 shadow-lg aspect-[9/16]"
      style={{
        backgroundColor: theme.cardBg,
        border: `3px solid ${theme.borderColor}`
      }}
    >
      {/* Inner Double-Border Frame */}
      <div
        className="flex h-full w-full flex-col justify-between rounded-2xl px-5 py-6 text-center"
        style={{
          border: `1.5px solid ${theme.secondaryBorder}55`,
          background: `linear-gradient(180deg, ${theme.cardBg} 0%, #FAF6F0 100%)`
        }}
      >
        {/* Top Ornament & Theme Pill */}
        <div className="flex flex-col items-center space-y-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider"
            style={{
              backgroundColor: theme.badgeBg,
              color: theme.badgeText
            }}
          >
            {theme.label}
          </span>
          <div className="w-full flex justify-center">
            <ThemeArtwork themeId={theme.id} />
          </div>
        </div>

        {/* Center Photo (Optional) + Recipient + Headline + Message Box */}
        <div className="my-auto flex flex-col items-center justify-center space-y-3.5 py-2">
          {imageDataUrl && (
            <div
              className="h-36 w-36 overflow-hidden rounded-2xl border-2 shadow-sm"
              style={{ borderColor: theme.borderColor }}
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
            style={{ color: theme.accentColor }}
          >
            {theme.isRip
              ? `In Loving Memory Of ${displayRecipient}`
              : `For ${displayRecipient}`}
          </p>

          <h2 className="text-3xl font-extrabold tracking-tight text-[#1C1917] leading-tight">
            {displayTitle}
          </h2>

          <div
            className="w-full rounded-2xl px-4 py-4"
            style={{
              backgroundColor: 'rgba(255, 253, 249, 0.85)',
              border: `1px solid ${theme.borderColor}28`
            }}
          >
            <p className="text-base font-medium text-[#2C221E] leading-relaxed whitespace-pre-line">
              {displayMessage}
            </p>
          </div>
        </div>

        {/* Bottom Signature & Subtle Watermark */}
        <div
          className="pt-3 border-t space-y-1"
          style={{ borderColor: `${theme.borderColor}30` }}
        >
          <p className="text-xs font-semibold text-[#786B63]">
            {theme.closingLabel || `${theme.label} Greeting from`}
          </p>
          <p className="text-base font-extrabold text-[#1C1917]">
            {displaySender}
          </p>
        </div>
      </div>
    </article>
  );
};
