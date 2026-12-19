import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Gift,
  ImagePlus,
  Loader2,
  Lock,
  MessageCircle,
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
  photoFirework: 'Individual Photo',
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
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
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
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoKb, setPhotoKb] = useState<number | null>(null);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [creatingSpace, setCreatingSpace] = useState(false);

  // Wishes & live state
  const [wishes, setWishes] = useState<XmasWishDocument[]>([]);
  const [fireworkBurstNonce, setFireworkBurstNonce] = useState(0);
  const prevWishCountRef = useRef(0);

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
  const activePhoto = isLiveSpace && space ? space.photoDataUrl : photoDataUrl;
  const unlockAtMs = space?.unlockAtMs ?? XMAS_TREE_UNLOCK_AT_MS;
  const isTreeUnlocked = activeMode !== 'tree' || nowMs >= unlockAtMs;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  // Update clock every 30s for countdown
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Load space by id when on /xmas/:id
  useEffect(() => {
    if (!id) {
      setSpace(null);
      setLoadingSpace(false);
      setSpaceError(null);
      setWishes([]);
      prevWishCountRef.current = 0;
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
        if (
          space.mode === 'photoFirework' &&
          prevWishCountRef.current > 0 &&
          nextWishes.length > prevWishCountRef.current
        ) {
          setFireworkBurstNonce((n) => n + 1);
        }
        prevWishCountRef.current = nextWishes.length;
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
      setPhotoDataUrl(result.dataUrl);
      setPhotoKb(result.sizeKb);
      showToast('success', `Photo ready (${result.sizeKb} KB).`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Photo compression failed.');
    } finally {
      setCompressingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCreateSpace = async (e: FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigured) {
      showToast('error', 'Firebase is not configured. Add VITE_FIREBASE_* keys to create links.');
      return;
    }
    if (draftMode === 'photoFirework' && !photoDataUrl) {
      showToast('error', 'Please upload your portrait photo for Individual Photo mode.');
      return;
    }

    setCreatingSpace(true);
    try {
      const created = await createXmasSpace({
        mode: draftMode,
        ownerName: ownerName.trim() || 'Friend',
        photoDataUrl: draftMode === 'photoFirework' ? photoDataUrl : undefined,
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

  const handleOpenLiveWishComposer = () => {
    setPendingSpot({ yNorm: 0.5, angle: 0, pos3D: { x: 0, y: 0, z: 0 } });
    setWishCharmId('star');
    setComposerOpen(true);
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
      if (activeMode === 'photoFirework') {
        setFireworkBurstNonce((n) => n + 1);
      }
      showToast(
        'success',
        activeMode === 'tree'
          ? 'Gift hidden inside the 3D tree!'
          : activeMode === 'nativity'
            ? 'Your prayer/wish is pinned!'
            : 'Your live Christmas wish is streaming!'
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

      {/* Main 9:16 3D WebGL Viewport */}
      <main className="w-full max-w-[420px] flex-1 flex flex-col items-center">
        <div className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden border border-[#FDE68A]/25 bg-[#050814] shadow-2xl">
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
              isTreeUnlocked={isTreeUnlocked}
              fireworkBurstNonce={fireworkBurstNonce}
              onValidSpotPick={handleValidSpotPick}
              onInvalidSpot={handleInvalidSpot}
              onSelectWish={(w) => setSelectedWish(w)}
            />
          )}

          {/* Live upward-scrolling wishes overlay ONLY for photoFirework mode */}
          {!loadingSpace && !spaceError && activeMode === 'photoFirework' && wishes.length > 0 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 overflow-hidden bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 pb-16 flex flex-col justify-end">
              <div className="space-y-1.5 animate-[calmFadeIn_0.5s_ease-out]">
                {wishes.slice(-5).map((w) => (
                  <div
                    key={w.id}
                    className="text-xs sm:text-sm font-medium text-[#FEF3C7] drop-shadow"
                  >
                    Message by {w.sender} : {w.message}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Floating Edit & Customize pill button to scroll past 3D canvas on mobile */}
          {!loadingSpace && !spaceError && (
            <button
              type="button"
              onClick={handleScrollToControls}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 min-h-[44px] px-5 rounded-full bg-[#FEF3C7] hover:bg-[#FDE68A] active:scale-95 text-[#0F172A] text-sm font-bold shadow-[0_6px_24px_rgba(0,0,0,0.55)] border border-[#D97706]/60 whitespace-nowrap flex items-center justify-center gap-1.5 transition-all"
            >
              <span>Edit &amp; Customize ↓</span>
            </button>
          )}
        </div>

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

              {space.mode === 'photoFirework' && (
                <button
                  type="button"
                  onClick={handleOpenLiveWishComposer}
                  className="w-full min-h-[48px] rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>Write a Christmas Wish (Live)</span>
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
              {/* Mode Switcher */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'tree', label: 'Christmas Tree', icon: TreePine },
                    { id: 'nativity', label: 'Birth of Jesus', icon: Star },
                    { id: 'photoFirework', label: 'Individual Photo', icon: ImagePlus },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = draftMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDraftMode(item.id)}
                      className={`min-h-[56px] p-2 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-colors ${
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

              {/* Individual Photo Upload (prominently above Your Name) */}
              {draftMode === 'photoFirework' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#FEF3C7]">
                    Portrait Photo (JPEG / WebP)
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[48px] px-4 rounded-xl border-2 border-dashed border-[#FDE68A]/70 bg-[#FDE68A]/10 hover:bg-[#FDE68A]/15 text-sm font-semibold text-[#FEF3C7] flex items-center justify-center gap-2 transition-colors"
                  >
                    {compressingPhoto ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Compressing photo...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>
                          {photoDataUrl
                            ? `Change Portrait Photo (${photoKb ?? ''} KB)`
                            : 'Upload Your Portrait Photo'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              )}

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
                {activeMode === 'tree'
                  ? 'Hide a Christmas Gift'
                  : activeMode === 'nativity'
                    ? 'Pin Your Wish to Jesus'
                    : 'Write a Christmas Wish (Live)'}
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeMode !== 'photoFirework' && (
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
            )}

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
