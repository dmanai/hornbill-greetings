import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Clock,
  Copy,
  ImagePlus,
  Loader2,
  MessageCircle,
  Send,
  Trash2,
} from 'lucide-react';
import { AppTopBar } from '../components/AppTopBar';
import { SkyBillboardSlot } from '../components/SkyBillboardSlot';
import { Toast, type ToastState } from '../components/Toast';
import { TrustNoteFooter } from '../components/TrustNoteFooter';
import {
  addXmasWish,
  createXmasSpace,
  fetchXmasSpace,
  isFirebaseConfigured,
  subscribeXmasWishes,
} from '../lib/xmasFirebase';
import { compressXmasPhoto } from '../lib/xmasImageCompression';
import type { OccasionId, XmasSpaceDocument, XmasWishDocument } from '../types/xmas';

const WISH_OCCASIONS: Array<{ id: OccasionId; label: string }> = [
  { id: 'birthday', label: 'Birthday' },
  { id: 'mothers_day', label: 'Wedding' },
  { id: 'good_friday', label: 'Church Prayer' },
  { id: 'christmas', label: 'Festival' },
];

function labelForOccasion(id: OccasionId): string {
  if (id === 'birthday') return 'Birthday';
  if (id === 'mothers_day') return 'Wedding';
  if (id === 'good_friday') return 'Church Prayer';
  if (id === 'christmas') return 'Festival';
  return id.replace(/_/g, ' ');
}

function formatTimeAgo(ms: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function LiveWishesPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isLiveWall = Boolean(id);

  // Loaded wall state
  const [loading, setLoading] = useState(Boolean(id));
  const [expired, setExpired] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [space, setSpace] = useState<XmasSpaceDocument | null>(null);
  const [wishes, setWishes] = useState<XmasWishDocument[]>([]);

  // Create form state
  const [occasion, setOccasion] = useState<OccasionId>('birthday');
  const [recipientName, setRecipientName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoKb, setPhotoKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [creating, setCreating] = useState(false);

  // Bottom 1-row wish input state
  const [senderName, setSenderName] = useState('');
  const [wishText, setWishText] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  useEffect(() => {
    if (!id) {
      setSpace(null);
      setWishes([]);
      setExpired(false);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setExpired(false);
    setErrorMsg(null);

    if (!isFirebaseConfigured) {
      setLoading(false);
      setErrorMsg('Firebase is not configured in this environment.');
      return;
    }

    fetchXmasSpace(id).then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (res.status === 'ok') {
        setSpace(res.space);
      } else if (res.status === 'expired') {
        setExpired(true);
      } else if (res.status === 'not_found') {
        setErrorMsg('This Live Wishes wall was not found.');
      } else {
        setErrorMsg(res.message);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!id || !space || !isFirebaseConfigured) return;
    const unsubscribe = subscribeXmasWishes(
      id,
      (list) => {
        setWishes(list);
        window.setTimeout(() => {
          scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }, 60);
      },
      () => showToast('error', 'Unable to sync live wishes.')
    );
    return () => unsubscribe();
  }, [id, space]);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type === 'image/gif') {
      showToast('error', 'Please upload a static JPEG, PNG, or WebP photo (max 120 KB).');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setCompressing(true);
    try {
      const res = await compressXmasPhoto(file);
      setPhotoDataUrl(res.dataUrl);
      setPhotoKb(res.sizeKb);
      showToast('success', `Photo ready (${res.sizeKb} KB).`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to compress photo.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCreateWall = async (e: FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigured) {
      showToast('error', 'Firebase is not configured.');
      return;
    }
    if (!recipientName.trim()) {
      showToast('error', 'Please enter who this wishes wall is for.');
      return;
    }
    setCreating(true);
    try {
      const created = await createXmasSpace({
        mode: 'nativity',
        occasion,
        recipientName: recipientName.trim(),
        ownerName: ownerName.trim() || 'Friend',
        photoDataUrl,
      });
      navigate(`/wishes/${created.id}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not create wishes wall.');
    } finally {
      setCreating(false);
    }
  };

  const handleSendWish = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    const msg = wishText.trim();
    if (!msg) return;
    setSending(true);
    try {
      await addXmasWish(id, {
        sender: senderName.trim() || 'Guest',
        anonymous: false,
        charmId: 'wall',
        message: msg,
        yNorm: 0.5,
        angle: 0,
        pos3D: { x: 0, y: 0, z: 0 },
      });
      setWishText('');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to post wish.');
    } finally {
      setSending(false);
    }
  };

  const shareUrl = useMemo(() => {
    if (!id) return '';
    return `${window.location.origin}/wishes/${id}`;
  }, [id]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('success', 'Wall link copied.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('error', 'Could not copy link.');
    }
  };

  const handleWhatsAppShare = () => {
    if (!shareUrl) return;
    const target = space?.recipientName || space?.ownerName || 'our celebration';
    const text = `Leave a live wish for ${target}:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  // LIVE WALL VIEW (/wishes/:id or /xmas/:id) — Mobile-safe fixed flex viewport
  if (isLiveWall) {
    return (
      <div className="min-h-dvh bg-[#FAF7F2] text-[#1F2421] flex flex-col">
        <AppTopBar />
        <Toast toast={toast} onDismiss={() => setToast(null)} />

        <div className="w-full max-w-md mx-auto h-[calc(100dvh-52px)] flex flex-col px-3 pt-2.5">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#B8860B]" />
            </div>
          ) : expired ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <Clock className="w-9 h-9 text-[#B8860B]" />
              <h1 className="text-lg font-bold text-[#1F2421]">
                This Live Wishes wall has expired
              </h1>
              <p className="text-xs text-[#57534E]">
                Walls automatically expire after 48 hours to keep everything fast and light.
              </p>
              <Link
                to="/wishes"
                className="min-h-[44px] px-5 rounded-xl bg-[#1F2421] text-[#FAF7F2] text-sm font-semibold inline-flex items-center"
              >
                Create a New Wall
              </Link>
            </div>
          ) : errorMsg ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <p className="text-sm text-[#991B1B]">{errorMsg}</p>
              <Link
                to="/wishes"
                className="min-h-[44px] px-5 rounded-xl bg-[#1F2421] text-[#FAF7F2] text-sm font-semibold inline-flex items-center"
              >
                Create a Live Wishes Wall
              </Link>
            </div>
          ) : (
            space && (
              <>
                {/* Clean Editorial 2D Header Card */}
                <section className="shrink-0 rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-3.5 shadow-xs space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      {space.photoDataUrl && (
                        <img
                          src={space.photoDataUrl}
                          alt={space.recipientName || space.ownerName}
                          className="w-12 h-12 rounded-xl object-cover border border-[#E8E2D9] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full bg-[#F3ECE1] text-[10px] font-bold uppercase tracking-wider text-[#B8860B]">
                            {labelForOccasion(space.occasion)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[10px] font-bold text-[#15803D]">
                            48h Live
                          </span>
                        </div>
                        <h1 className="mt-1 text-base font-bold text-[#1F2421] truncate">
                          Wishes for {space.recipientName || space.ownerName}
                        </h1>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#57534E]">
                      {wishes.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleWhatsAppShare}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Share on WhatsApp</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="min-h-[38px] px-3 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-xs font-semibold text-[#1F2421] inline-flex items-center gap-1"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </section>

                {/* Middle Scrollable Wishes Stream */}
                <section className="flex-1 min-h-0 overflow-y-auto py-3 space-y-2">
                  {wishes.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-6 text-[#78716C]">
                      <p className="text-sm font-medium text-[#1F2421]">No wishes yet</p>
                      <p className="text-xs mt-1">
                        Be the first to write a warm note below.
                      </p>
                    </div>
                  ) : (
                    wishes.map((w) => (
                      <article
                        key={w.id}
                        className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] px-3.5 py-2.5 shadow-2xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#B8860B]">{w.sender}</span>
                          <span className="text-[10px] text-[#78716C]">
                            {formatTimeAgo(w.createdAtMs)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#1F2421] leading-snug break-words">
                          {w.message}
                        </p>
                      </article>
                    ))
                  )}
                  <div ref={scrollEndRef} />
                </section>

                {/* Bottom 1-Row Input Bar (Always 100% Visible with Safe-Area Inset) */}
                <form
                  onSubmit={handleSendWish}
                  className="shrink-0 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-[#E8E2D9] bg-[#FAF7F2]"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={32}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Your Name"
                      aria-label="Your Name"
                      className="w-[30%] min-h-[44px] px-2.5 rounded-xl bg-[#FFFFFF] border border-[#E8E2D9] text-xs text-[#1F2421] placeholder:text-[#78716C] focus:outline-none focus:border-[#B8860B]"
                    />
                    <input
                      type="text"
                      maxLength={240}
                      value={wishText}
                      onChange={(e) => setWishText(e.target.value)}
                      placeholder="Write a wish..."
                      aria-label="Write a wish"
                      className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-[#FFFFFF] border border-[#E8E2D9] text-xs text-[#1F2421] placeholder:text-[#78716C] focus:outline-none focus:border-[#B8860B]"
                    />
                    <button
                      type="submit"
                      disabled={sending || !wishText.trim()}
                      aria-label="Send wish"
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1F2421] hover:bg-[#333834] disabled:opacity-45 text-[#FAF7F2] inline-flex items-center justify-center shrink-0 transition-colors"
                    >
                      {sending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </form>
              </>
            )
          )}
        </div>
      </div>
    );
  }

  // CREATE WALL VIEW (/wishes)
  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1F2421]">
      <AppTopBar />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <main className="w-full max-w-md mx-auto px-4 pt-4 pb-8 space-y-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#1F2421]">Live Wishes Wall</h1>
          <p className="text-xs text-[#57534E]">
            Create a calm group wall for Birthdays, Weddings, Church Prayers, or Festivals. Auto-deletes after 48 hours.
          </p>
        </div>

        <form
          onSubmit={handleCreateWall}
          className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 shadow-xs space-y-4"
        >
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#57534E]">Occasion</span>
            <div className="grid grid-cols-2 gap-2">
              {WISH_OCCASIONS.map((item) => {
                const active = occasion === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOccasion(item.id)}
                    className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#B8860B] text-white border-[#B8860B]'
                        : 'bg-[#FAF7F2] text-[#1F2421] border-[#E8E2D9] hover:bg-[#F3ECE1]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wallRecipient" className="block text-xs font-semibold text-[#57534E]">
              Wishes For (Name or Family)
            </label>
            <input
              id="wallRecipient"
              type="text"
              maxLength={80}
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="e.g. Samuel & Grace"
              className="w-full min-h-[46px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm text-[#1F2421] placeholder:text-[#78716C] focus:outline-none focus:border-[#B8860B]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="wallOwner" className="block text-xs font-semibold text-[#57534E]">
              Created By (Optional)
            </label>
            <input
              id="wallOwner"
              type="text"
              maxLength={80}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Youth Fellowship"
              className="w-full min-h-[46px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm text-[#1F2421] placeholder:text-[#78716C] focus:outline-none focus:border-[#B8860B]"
            />
          </div>

          <div className="space-y-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={compressing}
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 min-h-[44px] px-3 rounded-xl border border-dashed border-[#B8860B]/60 bg-[#FAF7F2] text-xs font-semibold text-[#1F2421] inline-flex items-center justify-center gap-1.5"
              >
                {compressing ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#B8860B]" />
                ) : (
                  <ImagePlus className="w-4 h-4 text-[#B8860B]" />
                )}
                <span>
                  {photoDataUrl
                    ? `Photo Ready (${photoKb ?? ''} KB)`
                    : 'Add Optional Photo (≤ 120 KB)'}
                </span>
              </button>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoDataUrl(undefined);
                    setPhotoKb(null);
                  }}
                  aria-label="Remove photo"
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E8E2D9] text-[#57534E] inline-flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating || compressing}
            className="w-full min-h-[48px] rounded-xl bg-[#1F2421] hover:bg-[#333834] disabled:opacity-60 text-[#FAF7F2] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>{creating ? 'Creating Wall...' : 'Create Live Wishes Wall'}</span>
          </button>
        </form>

        <SkyBillboardSlot compact />
        <TrustNoteFooter />
      </main>
    </div>
  );
}
