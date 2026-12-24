import { Check, Copy, ExternalLink, MessageCircle, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { THEMES } from '../config/themes';
import { buildWhatsAppShareUrl, normalizeWhatsAppDigits } from '../lib/whatsapp';
import type { GreetingDocument } from '../types/greeting';
import { ThemeArtwork } from './ThemeArtwork';

interface WhatsAppShareModalProps {
  greeting: GreetingDocument;
  initialPhone: string;
  isLocalPreview: boolean;
  sendMode?: 'single' | 'bulk';
  onPhoneChange: (phone: string) => void;
  onClose: () => void;
  onCopied: () => void;
}

export function WhatsAppShareModal({
  greeting,
  initialPhone,
  isLocalPreview,
  sendMode = 'single',
  onPhoneChange,
  onClose,
  onCopied,
}: WhatsAppShareModalProps) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [phone, setPhone] = useState(initialPhone);

  const theme = THEMES[greeting.themeId];
  const shareUrl = `${window.location.origin}/g/${greeting.id}?t=${greeting.themeId}`;

  const isBulk = sendMode === 'bulk' || greeting.recipientName === 'Hi!';
  const line1 = isBulk
    ? `Hi! ${greeting.title.trim() || theme.defaultTitle}`
    : greeting.title.trim() || theme.defaultTitle;
  const line2 = shareUrl;

  const whatsappText = `${line1}\n${line2}`;
  const whatsappHref = buildWhatsAppShareUrl(isBulk ? '' : phone, whatsappText);
  const normalizedDigits = isBulk ? '' : normalizeWhatsAppDigits(phone);

  const handlePhoneInput = (value: string) => {
    setPhone(value);
    onPhoneChange(value);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onCopied();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      onCopied();
    }
  };

  const handlePreview = () => {
    onClose();
    navigate(`/g/${greeting.id}?t=${greeting.themeId}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C1917]/40 backdrop-blur-[2px] p-3"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[#FAF7F2] border-2 border-[#D6CFC4] shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="share-modal-title" className="text-xl font-bold text-[#1C1917]">
              Ready to Share
            </h2>
            <p className="text-sm text-[#57534E]">
              {isLocalPreview
                ? 'Local preview link generated.'
                : 'Your 15-day greeting link is live.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl bg-[#EFE9DF] text-[#1C1917] hover:bg-[#E5DDD0]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLocalPreview && (
          <div className="rounded-xl bg-[#F3ECE1] border border-[#D97706]/40 px-3.5 py-2.5 text-sm font-medium text-[#2C221E]">
            Local preview mode — connect Firebase to make links live for 15 days
          </div>
        )}

        {/* Live Themed WhatsApp Chat Bubble Preview */}
        <div className="rounded-2xl bg-[#EFE9DF] p-3.5 border border-[#D6CFC4]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534E] mb-2">
            WhatsApp Preview
          </p>
          <div className="rounded-2xl rounded-tl-sm bg-[#FAF6F0] border border-[#D6CFC4] overflow-hidden shadow-xs">
            <div
              className="px-3 pt-3 pb-2 border-b border-[#E6DFD3]"
              style={{ backgroundColor: theme.badgeBg }}
            >
              <ThemeArtwork themeId={greeting.themeId} className="w-full h-10" />
              <p
                className="text-sm font-bold text-center mt-1"
                style={{ color: theme.primaryColor }}
              >
                {greeting.title}
              </p>
            </div>
            <div className="p-3 space-y-1 text-base text-[#1C1917] break-words">
              <p className="font-semibold">{line1}</p>
              <p className="text-sm font-medium underline break-all" style={{ color: '#15803D' }}>
                {line2}
              </p>
            </div>
          </div>
        </div>

        {/* Optional Direct WhatsApp Number (Single mode only) */}
        {!isBulk && (
          <div className="space-y-1.5">
            <label
              htmlFor="modalRecipientPhone"
              className="flex items-center gap-1.5 text-base font-semibold text-[#2C221E]"
            >
              <Phone className="w-4 h-4 text-[#15803D]" />
              <span>Recipient WhatsApp Number</span>
            </label>
            <input
              id="modalRecipientPhone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => handlePhoneInput(e.target.value)}
              placeholder="Enter 10-digit WhatsApp number"
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#D6CFC4] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
            />
            <p className="text-sm text-[#57534E]">
              {normalizedDigits
                ? `Opens chat directly with +${normalizedDigits} (never saved).`
                : 'Leave blank to choose a contact or group inside WhatsApp.'}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3 pt-1">
          <p className="text-xs font-medium text-[#57534E] text-center">
            Wait 2 seconds for the card preview to appear in WhatsApp before tapping Send.
          </p>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FAF7F2] font-semibold text-base flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{isBulk ? 'Share to Multiple on WhatsApp' : 'Send on WhatsApp'}</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#F3ECE1] hover:bg-[#EFE9DF] border border-[#D6CFC4] text-[#1C1917] font-semibold text-base flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-5 h-5 text-[#15803D]" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-5 h-5 text-[#B45309]" />
                <span>Copy Greeting Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePreview}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#B45309] text-[#B45309] font-semibold text-base flex items-center justify-center gap-2 transition-colors"
          >
            <ExternalLink className="w-5 h-5" />
            <span>Preview Live 3D Card</span>
          </button>
        </div>
      </div>
    </div>
  );
}
