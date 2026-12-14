import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ImagePlus, Loader2, MessageCircle, Sparkles, Trash2 } from 'lucide-react';
import { GreetingCardPreview } from '../components/GreetingCardPreview';
import { Toast, type ToastState } from '../components/Toast';
import { WhatsAppShareModal } from '../components/WhatsAppShareModal';
import { THEME_ORDER, THEMES } from '../config/themes';
import { createGreeting, generateShortId, isFirebaseConfigured } from '../lib/firebase';
import { compressGreetingImage } from '../lib/imageCompression';
import type { GreetingDocument, StudioMode, ThemeId } from '../types/greeting';

export function CreatorStudio() {
  const [mode, setMode] = useState<StudioMode>('quick');
  const [themeId, setThemeId] = useState<ThemeId>('christmas');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [title, setTitle] = useState(THEMES.christmas.defaultTitle);
  const [message, setMessage] = useState(THEMES.christmas.defaultMessage);
  const [senderName, setSenderName] = useState('');
  const [titleEdited, setTitleEdited] = useState(false);
  const [messageEdited, setMessageEdited] = useState(false);

  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [compressedKb, setCompressedKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [createdGreeting, setCreatedGreeting] = useState<GreetingDocument | null>(null);
  const [isLocalPreviewShare, setIsLocalPreviewShare] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeTheme = THEMES[themeId];

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ id: Date.now(), type, message: msg });
  };

  const handleThemeSelect = (nextThemeId: ThemeId) => {
    setThemeId(nextThemeId);
    const nextTheme = THEMES[nextThemeId];
    if (!titleEdited) {
      setTitle(nextTheme.defaultTitle);
    }
    if (!messageEdited) {
      setMessage(nextTheme.defaultMessage);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('error', 'Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    setCompressing(true);
    try {
      const result = await compressGreetingImage(file, mode);
      setImageDataUrl(result.dataUrl);
      setCompressedKb(result.sizeKb);
      showToast('success', `Photo compressed to ${result.sizeKb} KB and ready.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to compress image.';
      showToast('error', msg);
    } finally {
      setCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = () => {
    setImageDataUrl(undefined);
    setCompressedKb(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const finalRecipient =
      recipientName.trim() || (activeTheme.isMemorial ? 'Beloved Soul' : 'Dear Friend');
    const finalTitle = title.trim() || activeTheme.defaultTitle;
    const finalMessage = message.trim() || activeTheme.defaultMessage;
    const finalSender = senderName.trim() || 'Our Family';

    // Local preview fallback when Firebase .env is not yet configured
    if (!isFirebaseConfigured) {
      const nowMs = Date.now();
      setIsLocalPreviewShare(true);
      setCreatedGreeting({
        id: generateShortId(8),
        mode,
        themeId,
        recipientName: finalRecipient,
        title: finalTitle,
        message: finalMessage,
        senderName: finalSender,
        imageDataUrl,
        createdAtMs: nowMs,
        expiresAtMs: nowMs + 15 * 24 * 60 * 60 * 1000,
      });
      return;
    }

    setSubmitting(true);
    try {
      const doc = await createGreeting({
        mode,
        themeId,
        recipientName: finalRecipient,
        title: finalTitle,
        message: finalMessage,
        senderName: finalSender,
        imageDataUrl,
      });
      setIsLocalPreviewShare(false);
      setCreatedGreeting(doc);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not save your greeting. Please try again.';
      showToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917] pb-28">
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* Top Header */}
      <header className="w-full max-w-md mx-auto px-4 pt-5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1C1917] leading-tight">
              Hornbillaistudio
            </h1>
            <p className="text-base font-semibold text-[#57534E]">
              Digital Greetings
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3ECE1] border border-[#D6CFC4] text-sm font-semibold text-[#B45309]">
            <Sparkles className="w-4 h-4" />
            <span>Free</span>
          </span>
        </div>
      </header>

      <main className="w-full max-w-md mx-auto px-4 space-y-6">
        {/* Festive 3D Christmas Experiences Banner */}
        <Link
          to="/xmas"
          className="block w-full rounded-2xl bg-gradient-to-r from-[#14532D] via-[#991B1B] to-[#B45309] p-3.5 text-center text-[#FFFDF7] font-semibold text-sm shadow-md hover:brightness-110 transition-all border border-[#FDE68A]/40"
        >
          🎄 New: 3D Christmas Experiences (Christmas Tree • Birth of Jesus • Individual Photo)
        </Link>

        {/* TOP SECTION: Live Preview Card */}
        <section aria-label="Live Greeting Card Preview">
          <GreetingCardPreview
            mode={mode}
            themeId={themeId}
            recipientName={recipientName}
            title={title}
            message={message}
            senderName={senderName}
            imageDataUrl={imageDataUrl}
            showBadges
            onUploadClick={
              mode === 'card916' ? () => fileInputRef.current?.click() : undefined
            }
          />
        </section>

        {/* BOTTOM SECTION: All Edits Stacked Below */}
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            id="greeting-photo-upload"
          />

          {/* 1. Mode Switcher */}
          <section className="w-full max-w-full overflow-hidden rounded-2xl bg-[#FAF6F0] border border-[#E6DFD3] p-4 space-y-3">
            <h2 className="text-base font-bold text-[#1C1917]">1. Choose Card Style</h2>
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Card Mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'quick'}
                onClick={() => setMode('quick')}
                className={`min-h-[48px] px-3 py-2 rounded-xl text-base font-semibold border transition-colors ${
                  mode === 'quick'
                    ? 'bg-[#B45309] text-[#FAF7F2] border-[#B45309]'
                    : 'bg-[#F3ECE1] text-[#2C221E] border-[#D6CFC4] hover:bg-[#EFE9DF]'
                }`}
              >
                Quick Card Maker
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'card916'}
                onClick={() => setMode('card916')}
                className={`min-h-[48px] px-3 py-2 rounded-xl text-base font-semibold border transition-colors ${
                  mode === 'card916'
                    ? 'bg-[#B45309] text-[#FAF7F2] border-[#B45309]'
                    : 'bg-[#F3ECE1] text-[#2C221E] border-[#D6CFC4] hover:bg-[#EFE9DF]'
                }`}
              >
                Upload 9:16 Card
              </button>
            </div>
          </section>

          {/* Prominent 9:16 Upload Box immediately below Mode Switcher when Upload 9:16 Card is selected */}
          {mode === 'card916' && (
            <section className="w-full max-w-full overflow-hidden rounded-2xl bg-[#FAF6F0] border-2 border-[#B45309]/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#1C1917]">
                  Upload 9:16 Card Image
                </h2>
                <span className="text-sm font-medium text-[#57534E]">Max 150 KB</span>
              </div>

              <div className="flex flex-wrap gap-2">
                <label
                  htmlFor="greeting-photo-upload"
                  className="flex-1 min-w-[200px] min-h-[48px] px-4 py-2 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF7F2] font-semibold text-base flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {compressing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Compressing...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-5 h-5" />
                      <span>{imageDataUrl ? 'Change Image' : 'Choose 9:16 Card Image'}</span>
                    </>
                  )}
                </label>

                {imageDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="min-h-[48px] px-4 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#D6CFC4] text-[#991B1B] font-semibold text-base flex items-center justify-center gap-2 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              {compressedKb !== null && (
                <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-[#ECFDF5] border border-[#15803D]/30 text-sm font-semibold text-[#15803D]">
                  Image ready ({compressedKb} KB)
                </div>
              )}
            </section>
          )}

          {/* 2. 5 Dedicated Themes (Always visible) */}
          <section className="w-full max-w-full overflow-hidden rounded-2xl bg-[#FAF6F0] border border-[#E6DFD3] p-4 space-y-3">
            <h2 className="text-base font-bold text-[#1C1917]">2. Select Theme</h2>
            <div className="flex flex-wrap gap-2">
              {THEME_ORDER.map((id) => {
                const t = THEMES[id];
                const isSelected = themeId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleThemeSelect(id)}
                    aria-pressed={isSelected}
                    className={`min-h-[48px] px-4 py-2 rounded-xl text-base font-semibold border transition-colors flex items-center gap-2 ${
                      isSelected
                        ? 'text-[#FAF7F2] shadow-xs'
                        : 'bg-[#F3ECE1] text-[#2C221E] border-[#D6CFC4] hover:bg-[#EFE9DF]'
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: t.primaryColor, borderColor: t.primaryColor }
                        : undefined
                    }
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white/50"
                      style={{ backgroundColor: isSelected ? '#FAF7F2' : t.primaryColor }}
                    />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Client-Side Image Upload & Compression (Quick Card Maker) */}
          {mode === 'quick' && (
            <section className="w-full max-w-full overflow-hidden rounded-2xl bg-[#FAF6F0] border border-[#E6DFD3] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#1C1917]">
                  3. Add Photo (Optional)
                </h2>
                <span className="text-sm font-medium text-[#57534E]">Max 150 KB</span>
              </div>

              <div className="flex flex-wrap gap-2">
                <label
                  htmlFor="greeting-photo-upload"
                  className="flex-1 min-w-[180px] min-h-[48px] px-4 py-2 rounded-xl bg-[#F3ECE1] hover:bg-[#EFE9DF] border border-[#D6CFC4] text-[#1C1917] font-semibold text-base flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {compressing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-[#B45309]" />
                      <span>Compressing...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-5 h-5 text-[#B45309]" />
                      <span>{imageDataUrl ? 'Change Image' : 'Choose Photo'}</span>
                    </>
                  )}
                </label>

                {imageDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="min-h-[48px] px-4 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE9DF] border border-[#D6CFC4] text-[#991B1B] font-semibold text-base flex items-center justify-center gap-2 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              {compressedKb !== null && (
                <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-[#ECFDF5] border border-[#15803D]/30 text-sm font-semibold text-[#15803D]">
                  Image ready ({compressedKb} KB)
                </div>
              )}
            </section>
          )}

          {/* 4. Greeting Inputs (All Optional) */}
          <section className="w-full max-w-full overflow-hidden rounded-2xl bg-[#FAF6F0] border border-[#E6DFD3] p-4 space-y-4">
            <h2 className="text-base font-bold text-[#1C1917]">
              4. Personalize Greeting (Optional)
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="recipientName" className="block text-base font-semibold text-[#2C221E]">
                {activeTheme.recipientFieldLabel}
              </label>
              <input
                id="recipientName"
                type="text"
                maxLength={80}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder={activeTheme.recipientPlaceholder}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#D6CFC4] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#B45309]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="recipientPhone" className="block text-base font-semibold text-[#2C221E]">
                Recipient WhatsApp Number
              </label>
              <input
                id="recipientPhone"
                type="tel"
                inputMode="tel"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="e.g. +91 98XXXXXXXX (Optional - leave blank to pick from WhatsApp)"
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#D6CFC4] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#B45309]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="greetingTitle" className="block text-base font-semibold text-[#2C221E]">
                Greeting Title
              </label>
              <input
                id="greetingTitle"
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => {
                  setTitleEdited(true);
                  setTitle(e.target.value);
                }}
                placeholder={activeTheme.defaultTitle}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#D6CFC4] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#B45309]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="personalMessage" className="block text-base font-semibold text-[#2C221E]">
                Personal Message / Caption
              </label>
              <textarea
                id="personalMessage"
                rows={4}
                maxLength={400}
                value={message}
                onChange={(e) => {
                  setMessageEdited(true);
                  setMessage(e.target.value);
                }}
                placeholder="Write a warm personal note..."
                className="w-full min-h-[112px] px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#D6CFC4] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#B45309]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="senderName" className="block text-base font-semibold text-[#2C221E]">
                Sender Name
              </label>
              <input
                id="senderName"
                type="text"
                maxLength={80}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="e.g. Our Family"
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#D6CFC4] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#B45309]"
              />
            </div>
          </section>

          {/* Footer Attribution */}
          <footer className="text-center pb-2">
            <a
              href="https://hornbillaistudio.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center min-h-[48px] px-3 text-sm font-medium text-[#57534E] hover:text-[#B45309] underline underline-offset-4"
            >
              Powered by Hornbill AI Studio
            </a>
          </footer>

          {/* 5. Sticky Bottom Primary CTA */}
          <div className="fixed bottom-0 inset-x-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-xs border-t border-[#E6DFD3] px-4 py-3">
            <div className="w-full max-w-md mx-auto">
              <button
                type="submit"
                disabled={submitting || compressing}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-[#FAF7F2] font-semibold text-base flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Creating Link...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-5 h-5" />
                    <span>Create &amp; Share on WhatsApp</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </main>

      {createdGreeting && (
        <WhatsAppShareModal
          greeting={createdGreeting}
          initialPhone={recipientPhone}
          isLocalPreview={isLocalPreviewShare}
          onPhoneChange={setRecipientPhone}
          onClose={() => setCreatedGreeting(null)}
          onCopied={() => showToast('success', 'Greeting link copied to clipboard.')}
        />
      )}
    </div>
  );
}
