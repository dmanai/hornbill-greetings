import { THEMES } from '../config/themes';
import type { StudioMode, ThemeId } from '../types/greeting';
import { ThemeArtwork } from './ThemeArtwork';

interface GreetingCardPreviewProps {
  mode: StudioMode;
  themeId: ThemeId;
  recipientName: string;
  title: string;
  message: string;
  senderName: string;
  imageDataUrl?: string;
  showBadges?: boolean;
}

export function GreetingCardPreview({
  mode,
  themeId,
  recipientName,
  title,
  message,
  senderName,
  imageDataUrl,
  showBadges = true,
}: GreetingCardPreviewProps) {
  const theme = THEMES[themeId];
  const displayRecipient =
    recipientName.trim() || (theme.isMemorial ? 'Beloved Soul' : 'Dear Friend');
  const displayTitle = title.trim() || theme.defaultTitle;
  const displayMessage = message.trim() || theme.defaultMessage;
  const displaySender = senderName.trim() || 'Our Family';

  return (
    <div className="w-full max-w-full overflow-hidden">
      {showBadges && (
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-[#F3ECE1] text-[#2C221E] border border-[#D6CFC4]">
            Live Preview
          </span>
          <span
            className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border"
            style={{
              backgroundColor: theme.badgeBg,
              color: theme.badgeText,
              borderColor: `${theme.primaryColor}33`,
            }}
          >
            15-Day Free Link
          </span>
        </div>
      )}

      <article
        className="w-full max-w-full overflow-hidden rounded-2xl border-2 shadow-sm transition-colors duration-200"
        style={{
          backgroundColor: theme.cardBg,
          borderColor: theme.cardBorder,
        }}
      >
        {/* Top Decorative Ribbon */}
        <div
          className="h-2 w-full"
          style={{
            background: `linear-gradient(90deg, ${theme.primaryColor}, ${theme.secondaryColor})`,
          }}
        />

        {mode === 'card916' && imageDataUrl ? (
          <div className="p-4 space-y-4">
            <div className="w-full overflow-hidden rounded-xl border border-[#D6CFC4] bg-[#EFE9DF] aspect-[9/16] max-h-[460px] mx-auto">
              <img
                src={imageDataUrl}
                alt={`${displayTitle} greeting card`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="text-center space-y-2 px-2 pb-2">
              <p
                className="text-sm font-semibold tracking-wide uppercase"
                style={{ color: theme.primaryColor }}
              >
                {theme.isMemorial ? displayRecipient : `For ${displayRecipient}`}
              </p>
              <h2
                className="font-display text-2xl font-bold leading-tight break-words"
                style={{ color: '#1C1917' }}
              >
                {displayTitle}
              </h2>
              <p className="text-base text-[#2C221E] leading-relaxed whitespace-pre-line break-words">
                {displayMessage}
              </p>
              <div className="pt-2 border-t border-[#D6CFC4]/70">
                <p className="text-sm font-medium text-[#57534E]">
                  {theme.senderPrefix}{' '}
                  <span className="font-semibold text-[#1C1917]">{displaySender}</span>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <ThemeArtwork themeId={themeId} className="w-full h-12" />

            <div className="text-center space-y-2">
              <p
                className="text-sm font-semibold tracking-wide uppercase"
                style={{ color: theme.primaryColor }}
              >
                {theme.isMemorial ? displayRecipient : `For ${displayRecipient}`}
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold leading-tight break-words"
                style={{ color: '#1C1917' }}
              >
                {displayTitle}
              </h2>
            </div>

            {imageDataUrl && (
              <div className="w-full overflow-hidden rounded-xl border border-[#D6CFC4] bg-[#EFE9DF]">
                <img
                  src={imageDataUrl}
                  alt={`${displayTitle} photo`}
                  className="w-full max-h-64 object-cover"
                />
              </div>
            )}

            <div className="rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] p-4">
              <p className="text-base text-[#2C221E] leading-relaxed whitespace-pre-line break-words text-center">
                {displayMessage}
              </p>
            </div>

            <div className="pt-1 text-center">
              <p className="text-sm font-medium text-[#57534E]">
                {theme.senderPrefix}{' '}
                <span className="font-semibold text-[#1C1917]">{displaySender}</span>
              </p>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
