import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Gift,
  Loader2,
  Lock,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  TreePine,
  Upload,
  X,
} from 'lucide-react';
import {
  Christmas3DStage,
  type CameraPresetCommand,
  type ValidSpotPayload,
} from '../components/xmas/Christmas3DStage';
import { Toast, type ToastState } from '../components/Toast';
import {
  addXmasWish,
  createXmasSpace,
  fetchXmasSpace,
  isFirebaseConfigured,
  subscribeXmasWishes,
} from '../lib/xmasFirebase';
import { compressXmasPhoto } from '../lib/xmasImageCompression';
import {
  XMAS_TREE_UNLOCK_AT_MS,
  type XmasMode,
  type XmasSpaceDocument,
  type XmasWishDocument,
} from '../types/xmas';

const MODE_LABELS: Record<XmasMode, string> = {
  tree: 'Christmas Tree',
  nativity: 'Birth of Jesus',
};

const TREE_CHARMS = [
  { id: 'gift-red', label: 'Red Gift' },
  { id: 'gift-gold', label: 'Gold Gift' },
  { id: 'star', label: 'Gold Star' },
  { id: 'ornament', label: 'Bauble' },
];

const NATIVITY_CHARMS = [
  { id: 'star', label: 'Star' },
  { id: 'candle', label: 'Candle' },
  { id: 'dove', label: 'Dove' },
];

function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  const secs = Math.floor((diff % (60 * 1000)) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

export function Christmas3DExperience() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isLiveSpace = Boolean(id);

  // Space state
  const [loadingSpace, setLoadingSpace] = useState(Boolean(id));
  const [spaceError, setSpaceError] = useState<string | null>(null);
  const [space, setSpace] = useState<XmasSpaceDocument | null>(null);

  // Create/try state
  const [draftMode, setDraftMode] = useState<XmasMode>('tree');
  const [ownerName, setOwnerName] = useState('');
  const [draftPhotos, setDraftPhotos] = useState<
    Record<XmasMode, { dataUrl: string; kb: number } | null>
  >({
    tree: null,
    nativity: null,
  });
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [creatingSpace, setCreatingSpace] = useState(false);

  // Wishes & live state
  const [wishes, setWishes] = useState<XmasWishDocument[]>([]);
  const [celebrationNonce, setCelebrationNonce] = useState(0);
  const [quickSender, setQuickSender] = useState('');
  const [quickMessage, setQuickMessage] = useState('');
  const [sendingQuick, setSendingQuick] = useState(false);

  // Camera & placement state
  const [cameraPreset, setCameraPreset] = useState<CameraPresetCommand | null>(null);
  const [placingMode, setPlacingMode] = useState(false);
  const [invalidSpotError, setInvalidSpotError] = useState(false);
  const [pendingSpot, setPendingSpot] = useState<ValidSpotPayload | null>(null);

  // Wish composer modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [wishSender, setWishSender] = useState('');
  const [wishAnonymous, setWishAnonymous] = useState(false);
  const [wishCharmId, setWishCharmId] = useState('gift-red');
  const [wishMessage, setWishMessage] = useState('');
  const [submittingWish, setSubmittingWish] = useState(false);

  // Selected wish reader modal
  const [selectedWish, setSelectedWish] = useState<XmasWishDocument | null>(null);

  // Share & toast state
  const [copiedLink, setCopiedLink] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const controlsSectionRef = useRef<HTMLElement | null>(null);

  const handleScrollToControls = () => {
    const target = controlsSectionRef.current ?? document.getElementById('xmas-controls');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeMode: XmasMode = isLiveSpace && space ? space.mode : draftMode;
  const activeDraftPhoto = draftPhotos[draftMode];
  const activePhoto = isLiveSpace && space ? space.photoDataUrl : activeDraftPhoto?.dataUrl;
  const unlockAtMs = XMAS_TREE_UNLOCK_AT_MS;
  const isMidnightUnlocked = nowMs >= unlockAtMs;
  const isTreeUnlocked = activeMode !== 'tree' || isMidnightUnlocked;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  // Update clock every 1s for accurate Dec 24 midnight countdown & auto-unlock
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Load space by id when on /xmas/:id
  useEffect(() => {
    if (!id) {
      setSpace(null);
      setLoadingSpace(false);
      setSpaceError(null);
      setWishes([]);
      return;
    }

    let cancelled = false;
    setLoadingSpace(true);
    setSpaceError(null);

    if (!isFirebaseConfigured) {
      setLoadingSpace(false);
      setSpaceError('Firebase is not configured in this environment.');
      return;
    }

    fetchXmasSpace(id).then((res) => {
      if (cancelled) return;
      setLoadingSpace(false);
      if (res.status === 'ok') {
        setSpace(res.space);
      } else if (res.status === 'not_found') {
        setSpaceError('This 3D Christmas link was not found.');
      } else {
        setSpaceError(res.message);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Subscribe to live wishes on /xmas/:id
  useEffect(() => {
    if (!id || !space || !isFirebaseConfigured) return;

    const unsubscribe = subscribeXmasWishes(
      id,
      (nextWishes) => {
        setWishes(nextWishes);
      },
      () => {
        showToast('error', 'Unable to sync live wishes.');
      }
    );

    return () => unsubscribe();
  }, [id, space]);

  // Reset placement when mode changes
  useEffect(() => {
    setPlacingMode(false);
    setInvalidSpotError(false);
    setPendingSpot(null);
    setSelectedWish(null);
    setWishCharmId(activeMode === 'nativity' ? 'star' : 'gift-red');
  }, [activeMode]);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Please select a valid image file.');
      return;
    }
    setCompressingPhoto(true);
    try {
      const result = await compressXmasPhoto(file);
      const targetMode = draftMode;
      setDraftPhotos((prev) => ({
        ...prev,
        [targetMode]: { dataUrl: result.dataUrl, kb: result.sizeKb },
      }));
      showToast('success', `Photo ready (${result.sizeKb} KB).`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Photo compression failed.');
    } finally {
      setCompressingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetPhoto = () => {
    setDraftPhotos((prev) => ({
      ...prev,
      [draftMode]: null,
    }));
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast(
      'success',
      draftMode === 'tree' ? 'Reset to default Christmas tree.' : 'Reset to default Nativity scene.'
    );
  };

  const handleCreateSpace = async (e: FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigured) {
      showToast('error', 'Firebase is not configured. Add VITE_FIREBASE_* keys to create links.');
      return;
    }

    setCreatingSpace(true);
    try {
      const created = await createXmasSpace({
        mode: draftMode,
        ownerName: ownerName.trim() || 'Friend',
        photoDataUrl: draftPhotos[draftMode]?.dataUrl,
      });
      navigate(`/xmas/${created.id}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not create 3D link.');
    } finally {
      setCreatingSpace(false);
    }
  };

  const handleValidSpotPick = (spot: ValidSpotPayload) => {
    setInvalidSpotError(false);
    setPlacingMode(false);
    setPendingSpot(spot);
    setWishCharmId(activeMode === 'nativity' ? 'star' : 'gift-red');
    setComposerOpen(true);
  };

  const handleInvalidSpot = () => {
    setInvalidSpotError(true);
    window.setTimeout(() => setInvalidSpotError(false), 2600);
  };

  const handleSubmitWish = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !pendingSpot) return;
    const trimmedMsg = wishMessage.trim();
    if (!trimmedMsg) {
      showToast('error', 'Please write a short Christmas message.');
      return;
    }

    setSubmittingWish(true);
    try {
      await addXmasWish(id, {
        sender: wishSender.trim() || 'Friend',
        anonymous: wishAnonymous,
        charmId: wishCharmId,
        message: trimmedMsg,
        yNorm: pendingSpot.yNorm,
        angle: pendingSpot.angle,
        pos3D: pendingSpot.pos3D,
      });
      setComposerOpen(false);
      setWishMessage('');
      setPendingSpot(null);
      showToast(
        'success',
        activeMode === 'tree' ? 'Gift hidden inside the 3D tree!' : 'Your prayer/wish is pinned!'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save wish.');
    } finally {
      setSubmittingWish(false);
    }
  };

  const shareUrl = useMemo(() => {
    if (!id) return '';
    return `${window.location.origin}/xmas/${id}`;
  }, [id]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      showToast('success', '3D Christmas link copied!');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('error', 'Could not copy link.');
    }
  };

  const handleQuickGreetingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedMsg = quickMessage.trim();
    if (!trimmedMsg) {
      showToast('error', 'Please enter a greeting message.');
      return;
    }
    const senderName = quickSender.trim() || 'Guest';

    // On /xmas preview (no space id yet), show immediately in the live overlay
    if (!id || !isFirebaseConfigured) {
      const previewWish: XmasWishDocument = {
        id: `preview-${Date.now()}`,
        sender: senderName.slice(0, 60),
        anonymous: false,
        charmId: activeMode === 'nativity' ? 'star' : 'gift-gold',
        message: trimmedMsg.slice(0, 240),
        yNorm: 0.5,
        angle: 0,
        pos3D: { x: 0, y: 0, z: 0 },
        createdAtMs: Date.now(),
      };
      setWishes((prev) => [...prev, previewWish]);
      setQuickMessage('');
      setCelebrationNonce((n) => n + 1);
      return;
    }

    setSendingQuick(true);
    try {
      await addXmasWish(id, {
        sender: senderName,
        anonymous: false,
        charmId: activeMode === 'nativity' ? 'star' : 'gift-gold',
        message: trimmedMsg,
        yNorm: 0.5,
        angle: 0,
        pos3D: { x: 0, y: 0, z: 0 },
      });
      setQuickMessage('');
      setCelebrationNonce((n) => n + 1);
      showToast('success', 'Live greeting sent!');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not send greeting.');
    } finally {
      setSendingQuick(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (!shareUrl) return;
    const label = space?.ownerName ? `${space.ownerName}'s` : 'this';
    const text = `🎄 Open ${label} 3D Christmas Experience & leave your wish:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const charmChoices = activeMode === 'nativity' ? NATIVITY_CHARMS : TREE_CHARMS;

  return (
    <div className="min-h-dvh overflow-y-auto bg-[#070B16] text-[#F8FAFC] flex flex-col items-center px-3 py-3">
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* Top Header: ONLY HORNBILL AI STUDIO */}
      <header className="w-full max-w-[420px] py-1.5 text-center">
        <span className="text-xs font-bold tracking-[0.26em] uppercase text-[#FDE68A]">
          HORNBILL AI STUDIO
        </span>
      </header>

      {/* Main 9:16 3D WebGL Viewport with Champagne-Gold Studio Backdrop */}
      <main className="w-full max-w-[420px] flex-1 flex flex-col items-center">
        <div
          className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden border border-[#FDE68A]/30 shadow-2xl"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(217, 119, 6, 0.22), rgba(14, 12, 10, 0.96) 72%)',
          }}
        >
          {loadingSpace ? (
            <div className="w-full h-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#FDE68A]" />
            </div>
          ) : spaceError ? (
            <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center gap-3">
              <p className="text-sm text-red-300">{spaceError}</p>
              <Link
                to="/xmas"
                className="px-4 py-2 rounded-xl bg-[#D97706] text-white text-sm font-semibold"
              >
                Create Your Own 3D Experience
              </Link>
            </div>
          ) : (
            <Christmas3DStage
              mode={activeMode}
              wishes={wishes}
              photoDataUrl={activePhoto}
              cameraPreset={cameraPreset}
              placingMode={placingMode}
              isMidnightUnlocked={isMidnightUnlocked}
              celebrationNonce={celebrationNonce}
              onValidSpotPick={handleValidSpotPick}
              onInvalidSpot={handleInvalidSpot}
              onSelectWish={(w) => setSelectedWish(w)}
            />
          )}

          {/* Top Countdown Pill / Midnight Celebration Badge */}
          {!loadingSpace && !spaceError && (
            <div className="pointer-events-none absolute top-3 inset-x-0 z-20 flex justify-center px-3">
              {isMidnightUnlocked ? (
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#D97706]/85 backdrop-blur-md border border-[#FEF3C7]/70 text-[#FFFBEB] text-xs font-extrabold tracking-[0.16em] uppercase shadow-[0_0_24px_rgba(251,191,36,0.65)]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FEF3C7]" />
                  <span>MERRY CHRISTMAS</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-[#FDE68A]/35 text-[#FEF3C7] text-[11px] font-semibold tracking-wide shadow-lg">
                  <Lock className="w-3 h-3 text-[#FDE68A]" />
                  <span>Dec 25 Midnight • {formatCountdown(unlockAtMs, nowMs)}</span>
                </span>
              )}
            </div>
          )}

          {/* YouTube Live-Style Public Comments / Greetings Overlay (Bottom-Left) */}
          {!loadingSpace && !spaceError && wishes.length > 0 && (
            <div
              className="pointer-events-none absolute bottom-3 left-3 z-10 w-[62%] max-h-[34%] overflow-hidden flex flex-col justify-end gap-1.5"
              style={{
                maskImage: 'linear-gradient(to bottom, transparent, black 28%)',
                WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 28%)',
              }}
            >
              {wishes.slice(-6).map((w) => (
                <div
                  key={w.id}
                  className="inline-block max-w-full rounded-xl bg-black/50 backdrop-blur-sm border border-white/15 px-2.5 py-1 text-[11px] leading-snug text-[#FFFDF7] shadow-sm break-words"
                >
                  <span className="font-bold text-[#FDE68A]">{w.sender}:</span>{' '}
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          )}

          {/* Compact Edit & Customize pill button anchored at Bottom-Right */}
          {!loadingSpace && !spaceError && (
            <button
              type="button"
              onClick={handleScrollToControls}
              className="absolute bottom-3 right-3 z-20 min-h-[40px] px-3.5 rounded-full bg-[#FEF3C7] hover:bg-[#FDE68A] active:scale-95 text-[#0F172A] text-xs font-bold shadow-[0_6px_20px_rgba(0,0,0,0.55)] border border-[#D97706]/60 whitespace-nowrap flex items-center justify-center gap-1 transition-all"
            >
              <span>Edit &amp; Customize ↓</span>
            </button>
          )}
        </div>

        {/* Sleek 1-Row Live Christmas Greeting Composer (Right below the 9:16 stage) */}
        <form
          onSubmit={handleQuickGreetingSubmit}
          className="w-full mt-3 flex items-center gap-1.5 rounded-2xl border border-[#FDE68A]/25 bg-white/5 p-1.5 backdrop-blur-sm"
        >
          <input
            type="text"
            maxLength={32}
            value={quickSender}
            onChange={(e) => setQuickSender(e.target.value)}
            placeholder="Name"
            aria-label="Your name"
            className="w-24 min-h-[48px] px-3 rounded-xl bg-black/35 border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FDE68A]"
          />
          <input
            type="text"
            maxLength={240}
            value={quickMessage}
            onChange={(e) => setQuickMessage(e.target.value)}
            placeholder="Send a Live Christmas Greeting..."
            aria-label="Live Christmas greeting message"
            className="flex-1 min-w-0 min-h-[48px] px-3 rounded-xl bg-black/35 border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FDE68A]"
          />
          <button
            type="submit"
            disabled={sendingQuick}
            aria-label="Send greeting"
            className="min-h-[48px] px-3.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1 shrink-0 transition-colors"
          >
            {sendingQuick ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>

        {/* ALL titles, wish counters, mode switchers, camera buttons, and CTAs sit cleanly BELOW the 9:16 viewport */}
        <section
          id="xmas-controls"
          ref={controlsSectionRef}
          className="w-full mt-4 scroll-mt-4 space-y-4"
        >
          {/* Invalid Spot Red X Alert (outside 9:16 viewport) */}
          {invalidSpotError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/60 bg-red-950/80 px-3.5 py-2.5 text-sm font-semibold text-red-200">
              <X className="w-5 h-5 text-red-400 shrink-0" />
              <span>Invalid spot! Tap strictly inside the 3D Christmas tree</span>
            </div>
          )}

          {/* Placement Prompt Banner */}
          {placingMode && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FDE68A]/50 bg-[#1E293B] px-3.5 py-2.5 text-xs sm:text-sm text-[#FEF3C7]">
              <span>
                {activeMode === 'tree'
                  ? 'Tap strictly on the 3D Christmas tree to hide your gift.'
                  : 'Tap anywhere inside the Bethlehem cave or manger to pin your wish.'}
              </span>
              <button
                type="button"
                onClick={() => setPlacingMode(false)}
                className="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-semibold hover:bg-white/20"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Camera Preset Buttons */}
          <div className="grid grid-cols-3 gap-2">
            {(['front', 'back', 'top'] as const).map((view) => (
              <button
                key={view}
                type="button"
                onClick={() => setCameraPreset({ view, nonce: Date.now() })}
                className="min-h-[42px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#E2E8F0] transition-colors"
              >
                {view === 'front' ? 'Front View' : view === 'back' ? 'Back View' : "Bird's-Eye Top"}
              </button>
            ))}
          </div>

          {/* Title & Wish Counter */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-lg font-bold text-[#FEF3C7]">
                {isLiveSpace && space
                  ? `${space.ownerName}'s ${MODE_LABELS[space.mode]}`
                  : MODE_LABELS[draftMode]}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FDE68A]/15 text-xs font-semibold text-[#FDE68A]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {wishes.length} {wishes.length === 1 ? 'Wish' : 'Wishes'}
                </span>
              </span>
            </div>
            {activeMode === 'tree' && (
              <p className="text-xs text-[#CBD5E1] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#FDE68A]" />
                {isTreeUnlocked
                  ? 'Gifts unlocked! Rotate, zoom, and tap any glowing charm to unwrap.'
                  : `Gifts sealed until Dec 25, 2026 00:00 IST (${formatCountdown(unlockAtMs, nowMs)} left).`}
              </p>
            )}
          </div>

          {/* LIVE SPACE (/xmas/:id) INTERACTIVE CTAs & SHARE */}
          {isLiveSpace && space && (
            <div className="space-y-3">
              {space.mode === 'tree' && (
                <button
                  type="button"
                  onClick={() => setPlacingMode(true)}
                  className="w-full min-h-[48px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                >
                  <Gift className="w-5 h-5" />
                  <span>Hide a Christmas Gift Inside Tree</span>
                </button>
              )}

              {space.mode === 'nativity' && (
                <button
                  type="button"
                  onClick={() => setPlacingMode(true)}
                  className="w-full min-h-[48px] rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                >
                  <Star className="w-5 h-5" />
                  <span>Pin Your Wish to Jesus</span>
                </button>
              )}

              {/* One-tap Copy Link & Share on WhatsApp */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-[46px] rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 text-sm font-semibold text-white flex items-center justify-center gap-2"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="min-h-[46px] rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-[#052E16] text-sm font-bold flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Share on WhatsApp</span>
                </button>
              </div>

              <div className="text-center pt-1">
                <Link
                  to="/xmas"
                  className="text-xs font-semibold text-[#FDE68A] underline underline-offset-4"
                >
                  Create your own 3D Christmas link
                </Link>
              </div>
            </div>
          )}

          {/* CREATE / TRY (/xmas) CONTROLS */}
          {!isLiveSpace && (
            <form onSubmit={handleCreateSpace} className="space-y-4">
              {/* Mode Switcher (2-column grid: Christmas Tree & Birth of Jesus) */}
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'tree', label: 'Christmas Tree', icon: TreePine },
                    { id: 'nativity', label: 'Birth of Jesus', icon: Star },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = draftMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDraftMode(item.id)}
                      className={`min-h-[56px] p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-colors ${
                        active
                          ? 'border-[#FDE68A] bg-[#FDE68A]/15 text-[#FEF3C7]'
                          : 'border-white/15 bg-white/5 text-[#CBD5E1] hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-center leading-tight">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Photo Upload (for BOTH Christmas Tree & Birth of Jesus, right above Your Name) */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#FEF3C7]">
                  {draftMode === 'tree'
                    ? 'Upload Christmas Tree Photo (Optional — JPEG / WebP)'
                    : 'Upload Birth of Jesus Photo (Optional — JPEG / WebP)'}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/webp,image/png,image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <div className="flex items-center gap-2.5">
                  <div className="w-12 h-12 rounded-lg overflow-hidden border border-white/20 bg-[#050814] shrink-0">
                    <img
                      src={
                        activeDraftPhoto?.dataUrl ||
                        (draftMode === 'tree' ? '/xmas/royal-tree.jpg' : '/xmas/birth-of-jesus.jpg')
                      }
                      alt={draftMode === 'tree' ? 'Christmas Tree preview' : 'Birth of Jesus preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 min-h-[48px] px-3.5 rounded-xl border-2 border-dashed border-[#FDE68A]/70 bg-[#FDE68A]/10 hover:bg-[#FDE68A]/15 text-xs sm:text-sm font-semibold text-[#FEF3C7] flex items-center justify-center gap-2 transition-colors"
                  >
                    {compressingPhoto ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Compressing photo...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 shrink-0" />
                        <span className="truncate">
                          {activeDraftPhoto
                            ? `Change Photo (${activeDraftPhoto.kb} KB)`
                            : 'Choose Custom Photo'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
                {activeDraftPhoto && (
                  <button
                    type="button"
                    onClick={handleResetPhoto}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]/90 hover:text-[#FEF3C7] underline underline-offset-4"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {draftMode === 'tree' ? 'Reset to Default Tree' : 'Reset to Default Nativity'}
                    </span>
                  </button>
                )}
              </div>

              {/* Owner Name */}
              <div className="space-y-1.5">
                <label htmlFor="xmasOwnerName" className="block text-xs font-semibold text-[#CBD5E1]">
                  Your Name
                </label>
                <input
                  id="xmasOwnerName"
                  type="text"
                  maxLength={60}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Samuel"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FDE68A]"
                />
              </div>

              <button
                type="submit"
                disabled={creatingSpace || compressingPhoto}
                className="w-full min-h-[50px] px-5 rounded-xl bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#B45309] hover:brightness-110 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                {creatingSpace ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Creating 3D Link...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Create My 3D Link &amp; Invite Friends</span>
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      </main>

      {/* Footer: ONLY Hornbill AI Studio and Sky */}
      <footer className="w-full max-w-[420px] mt-8 pt-4 border-t border-white/10 flex items-center justify-center gap-6 text-xs text-slate-400">
        <a
          href="https://hornbillaistudio.in"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[#FDE68A] underline underline-offset-4"
        >
          Hornbill AI Studio
        </a>
        <a
          href="https://sky.hornbillaistudio.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[#FDE68A] underline underline-offset-4"
        >
          Sky
        </a>
      </footer>

      {/* Wish Composer Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSubmitWish}
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0F172A] p-5 space-y-4 text-white shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#FEF3C7]">
                {activeMode === 'tree' ? 'Hide a Christmas Gift' : 'Pin Your Wish to Jesus'}
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-300">Choose 3D Charm</span>
              <div className="grid grid-cols-4 gap-2">
                {charmChoices.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setWishCharmId(c.id)}
                    className={`py-2 px-1.5 rounded-xl border text-xs font-semibold ${
                      wishCharmId === c.id
                        ? 'border-[#FDE68A] bg-[#FDE68A]/20 text-[#FEF3C7]'
                        : 'border-white/15 bg-white/5 text-slate-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={wishAnonymous}
                  onChange={(e) => setWishAnonymous(e.target.checked)}
                  className="rounded"
                />
                <span>Send Anonymously</span>
              </label>
              {!wishAnonymous && (
                <input
                  type="text"
                  maxLength={50}
                  value={wishSender}
                  onChange={(e) => setWishSender(e.target.value)}
                  placeholder="Your Name (e.g. Tom)"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FDE68A]"
                />
              )}
            </div>

            <div className="space-y-1">
              <textarea
                rows={3}
                maxLength={240}
                value={wishMessage}
                onChange={(e) => setWishMessage(e.target.value)}
                placeholder="Write your Christmas wish (max 240 chars)..."
                className="w-full p-3 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FDE68A]"
              />
              <div className="text-right text-[11px] text-slate-400">
                {wishMessage.length}/240
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingWish}
              className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              {submittingWish ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{submittingWish ? 'Saving...' : 'Save & Place in 3D'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Selected Wish Reader Modal */}
      {selectedWish && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#FDE68A]/30 bg-[#0F172A] p-5 space-y-3 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FDE68A]">
                {activeMode === 'tree' ? 'Hidden Christmas Gift' : 'Pinned Christmas Wish'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedWish(null)}
                className="p-1 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeMode === 'tree' && !isTreeUnlocked ? (
              <div className="py-4 text-center space-y-2">
                <Lock className="w-8 h-8 text-[#FDE68A] mx-auto" />
                <p className="text-sm font-semibold text-[#FEF3C7]">
                  Sealed by {selectedWish.sender}
                </p>
                <p className="text-xs text-slate-300">
                  Unlocks on December 25, 2026 at 00:00:00 IST ({formatCountdown(unlockAtMs, nowMs)} remaining).
                </p>
              </div>
            ) : (
              <div className="space-y-2 py-2">
                <p className="text-sm text-[#F8FAFC] leading-relaxed">{selectedWish.message}</p>
                <p className="text-xs font-semibold text-[#FDE68A]">— {selectedWish.sender}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
