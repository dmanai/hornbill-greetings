import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Check,
  Clock,
  Copy,
  Gift,
  Loader2,
  Lock,
  MessageCircle,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  Star,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  Christmas3DStage,
  type CameraPresetCommand,
  type ValidSpotPayload,
} from '../components/xmas/Christmas3DStage';
import { Toast, type ToastState } from '../components/Toast';
import { TopModeSwitcher } from '../components/TopModeSwitcher';
import { playOccasionGreeting, stopOccasionAudio } from '../lib/occasionAudio';
import { OCCASIONS, OCCASION_MAP, getDefaultOccasionImageUrl } from '../lib/occasions';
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
  type OccasionId,
  type XmasMode,
  type XmasSpaceDocument,
  type XmasWishDocument,
} from '../types/xmas';

const MODE_LABELS: Record<XmasMode, string> = {
  tree: '4D Greet',
  nativity: '4D Wishes',
};

const REACTION_EMOJIS = ['❤️', '✨', '🎄', '🎉'] as const;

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

interface FloatingReaction {
  id: number;
  emoji: string;
  leftPct: number;
}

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
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const isLiveSpace = Boolean(id);

  // Space state
  const [loadingSpace, setLoadingSpace] = useState(Boolean(id));
  const [spaceExpired, setSpaceExpired] = useState(false);
  const [spaceError, setSpaceError] = useState<string | null>(null);
  const [space, setSpace] = useState<XmasSpaceDocument | null>(null);

  // Create/try state (synced with ?mode=tree | ?mode=nativity)
  const initialParamMode: XmasMode =
    searchParams.get('mode') === 'nativity' ? 'nativity' : 'tree';
  const [draftMode, setDraftMode] = useState<XmasMode>(initialParamMode);

  useEffect(() => {
    if (isLiveSpace) return;
    const param = searchParams.get('mode');
    const nextMode: XmasMode = param === 'nativity' ? 'nativity' : 'tree';
    setDraftMode(nextMode);
  }, [searchParams, isLiveSpace]);

  const handleSelectXmasMode = useCallback(
    (nextMode: XmasMode) => {
      if (isLiveSpace) {
        navigate(`/xmas?mode=${nextMode}`);
        return;
      }
      setDraftMode(nextMode);
      setSearchParams({ mode: nextMode }, { replace: true });
    },
    [isLiveSpace, navigate, setSearchParams]
  );
  const [draftOccasion, setDraftOccasion] = useState<OccasionId>('christmas');
  const [useCustomUpload, setUseCustomUpload] = useState(false);
  const [autoCutout, setAutoCutout] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [lockedHintPulse, setLockedHintPulse] = useState(false);
  const [draftPhotos, setDraftPhotos] = useState<
    Record<XmasMode, { dataUrl: string; kb: number } | null>
  >({
    tree: null,
    nativity: null,
  });
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [creatingSpace, setCreatingSpace] = useState(false);

  // Wishes & 4D live state
  const [wishes, setWishes] = useState<XmasWishDocument[]>([]);
  const [celebrationNonce, setCelebrationNonce] = useState(0);
  const [quickSender, setQuickSender] = useState('');
  const [quickMessage, setQuickMessage] = useState('');
  const [sendingQuick, setSendingQuick] = useState(false);

  // 4D Sensory Layer (reactions, sound, gyroscope, gift box, dome)
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [gyroOffset, setGyroOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isGiftUnwrapped, setIsGiftUnwrapped] = useState(false);
  const [isInsideDome, setIsInsideDome] = useState(false);
  const lastShakeRef = useRef(0);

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
  const activeOccasion: OccasionId = isLiveSpace && space ? space.occasion : draftOccasion;
  const activeOccasionCfg = OCCASION_MAP[activeOccasion] || OCCASION_MAP.christmas;
  const activeOwnerName = isLiveSpace && space ? space.ownerName : ownerName;
  const activeRecipientName = isLiveSpace && space ? space.recipientName : recipientName;
  const activeGiftMessage = isLiveSpace && space ? space.giftMessage : giftMessage;
  const activeDraftPhoto = draftPhotos[draftMode];
  const activePhoto = isLiveSpace && space ? space.photoDataUrl : activeDraftPhoto?.dataUrl;
  const unlockAtMs = XMAS_TREE_UNLOCK_AT_MS;
  const isMidnightUnlocked = nowMs >= unlockAtMs;
  const isTreeUnlocked = activeMode !== 'tree' || activeOccasion !== 'christmas' || isMidnightUnlocked;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  // Trigger 4D burst + floating emoji + haptic + optional Web Audio bell chime
  const trigger4DPulse = useCallback(
    (emoji = '✨') => {
      setCelebrationNonce((n) => n + 1);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(25);
      }
      const batch: FloatingReaction[] = Array.from({ length: 4 }, (_, i) => ({
        id: Date.now() + Math.floor(Math.random() * 10000) + i,
        emoji,
        leftPct: 16 + Math.random() * 68,
      }));
      setFloatingReactions((prev) => [...prev.slice(-16), ...batch]);
      window.setTimeout(() => {
        const ids = new Set(batch.map((b) => b.id));
        setFloatingReactions((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 1950);
    },
    [soundEnabled]
  );

  // Update clock every 1s for accurate countdown & auto-unlock
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // DeviceOrientation listener when 4D Tilt is enabled
  useEffect(() => {
    if (!gyroEnabled || typeof window === 'undefined') return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      const gamma = e.gamma ?? 0; // left/right tilt (-90..90)
      const beta = (e.beta ?? 45) - 45; // front/back tilt
      setGyroOffset({
        x: Math.max(-1, Math.min(1, gamma / 28)),
        y: Math.max(-1, Math.min(1, beta / 28)),
      });
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [gyroEnabled]);

  // Shake detection (devicemotion) for 4D pulse burst
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0);
      const now = Date.now();
      if (mag > 22 && now - lastShakeRef.current > 1200) {
        lastShakeRef.current = now;
        trigger4DPulse('✨');
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [trigger4DPulse]);

  const handleEnableGyro = async () => {
    if (typeof window === 'undefined') return;
    const devOri = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const res = await devOri.requestPermission();
        if (res === 'granted') {
          setGyroEnabled(true);
          showToast('success', '4D Tilt enabled! Gently tilt your phone.');
        } else {
          showToast('error', 'Motion permission denied.');
        }
      } catch {
        showToast('error', 'Could not enable 4D Tilt.');
      }
    } else {
      setGyroEnabled((prev) => !prev);
      showToast('success', !gyroEnabled ? '4D Tilt enabled!' : '4D Tilt paused.');
    }
  };

  // Load space by id when on /xmas/:id
  useEffect(() => {
    if (!id) {
      setSpace(null);
      setSpaceExpired(false);
      setLoadingSpace(false);
      setSpaceError(null);
      setWishes([]);
      return;
    }

    let cancelled = false;
    setLoadingSpace(true);
    setSpaceExpired(false);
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
      } else if (res.status === 'expired') {
        setSpaceExpired(true);
      } else if (res.status === 'not_found') {
        setSpaceError('This 4D greeting link was not found.');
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

  // Reset placement, gift box, dome, and cancel audio when switching modes
  useEffect(() => {
    stopOccasionAudio();
    setPlacingMode(false);
    setInvalidSpotError(false);
    setPendingSpot(null);
    setSelectedWish(null);
    setIsInsideDome(false);
    setIsGiftUnwrapped(activeMode !== 'tree');
    setWishCharmId(activeMode === 'nativity' ? 'star' : 'gift-red');
  }, [activeMode]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => stopOccasionAudio();
  }, []);

  const handleTapLockedBox = useCallback(() => {
    setLockedHintPulse(true);
    showToast('error', "Tap 'Step Inside 4D' first to open your gift.");
    window.setTimeout(() => setLockedHintPulse(false), 1800);
  }, []);

  const handleUnwrapGift = useCallback(() => {
    setIsGiftUnwrapped(true);
    setCelebrationNonce((n) => n + 1);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(35);
    }
    if (soundEnabled) {
      playOccasionGreeting(activeOccasion, activeRecipientName, activeOwnerName);
    }
  }, [soundEnabled, activeOccasion, activeRecipientName, activeOwnerName]);

  const handleRewrapGift = () => {
    stopOccasionAudio();
    setIsInsideDome(false);
    setIsGiftUnwrapped(false);
  };

  const handleToggleInsideDome = async () => {
    const next = !isInsideDome;
    if (next && typeof window !== 'undefined') {
      const devOri = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof devOri?.requestPermission === 'function') {
        try {
          const res = await devOri.requestPermission();
          if (res === 'granted') {
            setGyroEnabled(true);
          }
        } catch {
          // Gracefully fall back to drag/auto-sway
        }
      } else {
        setGyroEnabled(true);
      }
    }
    setIsInsideDome(next);
  };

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
    setUseCustomUpload(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast('success', 'Using Auto-Generated 4D Gift.');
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
        occasion: draftOccasion,
        ownerName: ownerName.trim() || 'Friend',
        recipientName: recipientName.trim() || undefined,
        giftMessage: draftMode === 'tree' ? giftMessage.trim() || undefined : undefined,
        photoDataUrl: draftPhotos[draftMode]?.dataUrl,
      });
      navigate(`/xmas/${created.id}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not create 4D link.');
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
      showToast('error', 'Please write a short message.');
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
      trigger4DPulse('✨');
      showToast('success', 'Your wish is pinned to the 4D card!');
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
      showToast('success', '4D greeting link copied!');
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
      trigger4DPulse('🎉');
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
      trigger4DPulse('🎉');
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
    const text = `✨ Open ${label} 4D ${activeOccasionCfg.label} Greeting & leave your wish:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const charmChoices = activeMode === 'nativity' ? NATIVITY_CHARMS : TREE_CHARMS;
  const previewFallback = getDefaultOccasionImageUrl(draftOccasion, draftMode);

  return (
    <div className="min-h-dvh overflow-y-auto bg-[#070B16] text-[#F8FAFC] flex flex-col items-center px-3 py-3">
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {/* Top Header: ONLY HORNBILL AI STUDIO */}
      <header className="w-full max-w-[420px] py-1.5 text-center">
        <span className="text-xs font-bold tracking-[0.26em] uppercase text-[#FDE68A]">
          HORNBILL AI STUDIO
        </span>
      </header>

      {/* Unified 3-Tab Top Switcher */}
      <div className="w-full max-w-[420px] mb-2.5">
        <TopModeSwitcher
          activeTab={!isLiveSpace ? draftMode : null}
          variant="dark"
          onSelectXmasMode={!isLiveSpace ? handleSelectXmasMode : undefined}
        />
      </div>

      {/* Main 9:16 4D WebGL Viewport with Champagne-Gold Studio Backdrop */}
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
          ) : spaceExpired ? (
            <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center gap-4">
              <Clock className="w-10 h-10 text-[#FDE68A]" />
              <div className="space-y-1.5">
                <h1 className="text-lg font-bold text-[#FEF3C7]">
                  This 4D greeting has expired (48-hour limit)
                </h1>
                <p className="text-xs text-slate-300">
                  Links and wishes automatically delete after 48 hours to keep storage fast and clean.
                </p>
              </div>
              <Link
                to="/xmas"
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-bold inline-flex items-center justify-center"
              >
                Create a New Greeting
              </Link>
            </div>
          ) : spaceError ? (
            <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center gap-3">
              <p className="text-sm text-red-300">{spaceError}</p>
              <Link
                to="/xmas"
                className="px-4 py-2 rounded-xl bg-[#D97706] text-white text-sm font-semibold"
              >
                Create a New Greeting
              </Link>
            </div>
          ) : (
            <Christmas3DStage
              mode={activeMode}
              occasion={activeOccasion}
              ownerName={activeOwnerName}
              recipientName={activeRecipientName}
              wishes={wishes}
              photoDataUrl={activePhoto}
              autoCutout={autoCutout}
              cameraPreset={cameraPreset}
              placingMode={placingMode}
              isMidnightUnlocked={isMidnightUnlocked}
              isGiftUnwrapped={isGiftUnwrapped}
              isInsideDome={isInsideDome}
              celebrationNonce={celebrationNonce}
              gyroOffset={gyroOffset}
              onUnwrapGift={handleUnwrapGift}
              onTapLockedBox={handleTapLockedBox}
              onValidSpotPick={handleValidSpotPick}
              onInvalidSpot={handleInvalidSpot}
              onSelectWish={(w) => setSelectedWish(w)}
            />
          )}

          {/* Strict 2-Step Unlock Overlay on Closed 3D Gift Box (4D Greet) */}
          {!loadingSpace &&
            !spaceExpired &&
            !spaceError &&
            activeMode === 'tree' &&
            !isGiftUnwrapped && (
              <div className="pointer-events-none absolute inset-x-0 bottom-16 z-20 flex flex-col items-center gap-2 px-4">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-[#D4AF37]/75 text-[#FEF3C7] text-xs font-semibold shadow-lg">
                  {activeRecipientName?.trim() ? (
                    <>
                      <span>For {activeRecipientName.trim()}</span>
                      <span className="text-[#D4AF37]">•</span>
                    </>
                  ) : null}
                  <span>From {activeOwnerName.trim() || 'Friend'}</span>
                </div>
                {!isInsideDome ? (
                  <button
                    type="button"
                    onClick={handleToggleInsideDome}
                    className={`pointer-events-auto min-h-[46px] px-5 rounded-full bg-black/60 hover:bg-black/75 backdrop-blur-md border border-[#FDE68A]/80 text-[#FEF3C7] text-xs sm:text-sm font-bold shadow-[0_0_24px_rgba(212,175,55,0.45)] active:scale-95 transition-all ${
                      lockedHintPulse ? 'animate-pulse ring-2 ring-[#FDE68A]' : ''
                    }`}
                  >
                    ✨ Step Inside 4D to Unlock Gift
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleUnwrapGift}
                    className="pointer-events-auto min-h-[46px] px-5 rounded-full bg-[#D97706] hover:bg-[#B45309] backdrop-blur-md border border-[#FEF3C7]/80 text-white text-sm font-bold shadow-[0_0_26px_rgba(217,119,6,0.65)] active:scale-95 transition-all"
                  >
                    🎁 Click to Open Gift
                  </button>
                )}
              </div>
            )}

          {/* Elegant Frosted Gold-Trimmed "Message Inside the Box" Card after Unwrapping */}
          {!loadingSpace &&
            !spaceExpired &&
            !spaceError &&
            activeMode === 'tree' &&
            isGiftUnwrapped &&
            activeGiftMessage?.trim() && (
              <div className="pointer-events-none absolute inset-x-4 bottom-16 z-20 flex justify-center">
                <div className="max-w-[92%] rounded-2xl bg-black/60 backdrop-blur-md border border-[#D4AF37]/75 px-4 py-3 text-center shadow-xl">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FDE68A] mb-1">
                    Message Inside the Box
                  </p>
                  <p className="text-xs sm:text-sm text-[#FFFBEB] leading-relaxed">
                    {activeGiftMessage.trim()}
                  </p>
                </div>
              </div>
            )}

          {/* Top Countdown Pill / Midnight Celebration Badge (Christmas) */}
          {!loadingSpace && !spaceExpired && !spaceError && activeOccasion === 'christmas' && (
            <div
              className={`pointer-events-none absolute top-3 z-20 flex px-3 ${
                activeMode === 'nativity' ? 'left-0 justify-start' : 'inset-x-0 justify-center'
              }`}
            >
              {isMidnightUnlocked ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D97706]/85 backdrop-blur-md border border-[#FEF3C7]/70 text-[#FFFBEB] text-[11px] font-extrabold tracking-[0.14em] uppercase shadow-[0_0_24px_rgba(251,191,36,0.65)]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FEF3C7]" />
                  <span>MERRY CHRISTMAS</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-[#FDE68A]/35 text-[#FEF3C7] text-[10px] font-semibold tracking-wide shadow-lg">
                  <Lock className="w-3 h-3 text-[#FDE68A]" />
                  <span>{formatCountdown(unlockAtMs, nowMs)}</span>
                </span>
              )}
            </div>
          )}

          {/* Floating 4D Reaction Emojis */}
          {floatingReactions.length > 0 && (
            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              {floatingReactions.map((item) => (
                <span
                  key={item.id}
                  style={{ left: `${item.leftPct}%`, bottom: '14%' }}
                  className="absolute text-2xl animate-float-up drop-shadow-lg"
                >
                  {item.emoji}
                </span>
              ))}
            </div>
          )}

          {/* YouTube Live-Style Public Comments / Greetings Overlay (Bottom-Left) */}
          {!loadingSpace && !spaceExpired && !spaceError && wishes.length > 0 && (
            <div
              className={`pointer-events-none absolute left-3 z-10 max-h-[34%] overflow-hidden flex flex-col justify-end gap-1.5 ${
                activeMode === 'nativity' ? 'bottom-[60px] right-3' : 'bottom-3 w-[62%]'
              }`}
              style={{
                maskImage: 'linear-gradient(to bottom, transparent, black 28%)',
                WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 28%)',
              }}
            >
              {wishes.slice(-6).map((w) => (
                <div
                  key={w.id}
                  className="inline-block max-w-fit rounded-xl bg-black/50 backdrop-blur-sm border border-white/15 px-2.5 py-1 text-[11px] leading-snug text-[#FFFDF7] shadow-sm break-words"
                >
                  <span className="font-bold text-[#FDE68A]">{w.sender}:</span>{' '}
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          )}

          {/* Transparent Live Chat Composer INSIDE bottom of 9:16 stage for 4D Wishes */}
          {!loadingSpace && !spaceExpired && !spaceError && activeMode === 'nativity' && (
            <form
              onSubmit={handleQuickGreetingSubmit}
              className="pointer-events-auto absolute bottom-2.5 inset-x-2.5 z-20 min-h-[44px] flex items-center gap-1.5 rounded-full backdrop-blur-md bg-black/35 border border-white/15 px-2 py-1 shadow-lg"
            >
              <input
                type="text"
                maxLength={32}
                value={quickSender}
                onChange={(e) => setQuickSender(e.target.value)}
                placeholder="Name"
                aria-label="Your name"
                className="w-[28%] min-h-[36px] px-2.5 rounded-full bg-white/10 border border-white/10 text-[11px] text-white placeholder:text-slate-300 focus:outline-none focus:border-[#FDE68A]"
              />
              <input
                type="text"
                maxLength={240}
                value={quickMessage}
                onChange={(e) => setQuickMessage(e.target.value)}
                placeholder="Write a live wish..."
                aria-label="Live wish message"
                className="flex-1 min-w-0 min-h-[36px] px-2.5 rounded-full bg-white/10 border border-white/10 text-[11px] text-white placeholder:text-slate-300 focus:outline-none focus:border-[#FDE68A]"
              />
              <button
                type="submit"
                disabled={sendingQuick}
                aria-label="Send live wish"
                className="w-9 h-9 rounded-full bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(217,119,6,0.7)] transition-colors"
              >
                {sendingQuick ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          )}

          {/* Compact Edit & Customize pill (top-right in 4D Wishes so it never hits chat bar; bottom-right in 4D Greet) */}
          {!loadingSpace && !spaceExpired && !spaceError && (
            <button
              type="button"
              onClick={handleScrollToControls}
              className={`absolute right-3 z-20 min-h-[38px] px-3 rounded-full bg-[#FEF3C7] hover:bg-[#FDE68A] active:scale-95 text-[#0F172A] text-[11px] font-bold shadow-[0_6px_20px_rgba(0,0,0,0.55)] border border-[#D97706]/60 whitespace-nowrap flex items-center justify-center gap-1 transition-all ${
                activeMode === 'nativity' ? 'top-3' : 'bottom-3'
              }`}
            >
              <span>Edit &amp; Customize ↓</span>
            </button>
          )}
        </div>

        {/* Step Inside 4D & Re-wrap Action Pills */}
        {!loadingSpace && !spaceExpired && !spaceError && (
          <div className="w-full mt-2.5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleToggleInsideDome}
              className={`flex-1 min-h-[42px] px-3.5 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                isInsideDome
                  ? 'border-[#FDE68A] bg-[#D97706] text-white shadow-[0_0_18px_rgba(217,119,6,0.5)]'
                  : 'border-[#FDE68A]/50 bg-[#FDE68A]/15 hover:bg-[#FDE68A]/25 text-[#FEF3C7]'
              }`}
            >
              <span>{isInsideDome ? 'Exit 4D Dome' : '✨ Step Inside 4D'}</span>
            </button>
            {activeMode === 'tree' && isGiftUnwrapped && (
              <button
                type="button"
                onClick={handleRewrapGift}
                className="min-h-[42px] px-3.5 rounded-full border border-white/15 bg-white/10 hover:bg-white/15 text-xs font-bold text-[#FEF3C7] whitespace-nowrap transition-colors"
              >
                🎁 Re-wrap
              </button>
            )}
          </div>
        )}

        {/* 1-Tap 4D Reaction Bar + Sound Toggle + Gyroscope Tilt */}
        {!loadingSpace && !spaceExpired && !spaceError && (
          <div className="w-full mt-2.5 flex items-center justify-between gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-2 py-1.5">
            <div className="flex items-center gap-1">
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => trigger4DPulse(emoji)}
                  aria-label={`Send ${emoji} reaction`}
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 active:scale-90 text-base flex items-center justify-center transition-all"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleEnableGyro}
                className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  gyroEnabled
                    ? 'border-[#FDE68A] bg-[#FDE68A]/20 text-[#FEF3C7]'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{gyroEnabled ? '4D On' : '4D Tilt'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) {
                    if (activeMode === 'nativity' || isGiftUnwrapped) {
                      playOccasionGreeting(activeOccasion, activeRecipientName, activeOwnerName);
                    }
                  } else {
                    stopOccasionAudio();
                  }
                }}
                aria-label={soundEnabled ? 'Mute chime sound' : 'Enable chime sound'}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                  soundEnabled
                    ? 'border-[#FDE68A] bg-[#FDE68A]/20 text-[#FEF3C7]'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* Sleek 1-Row Live Greeting Composer (Below stage for 4D Greet only; 4D Wishes uses inside transparent bar) */}
        {activeMode === 'tree' && (
          <form
            onSubmit={handleQuickGreetingSubmit}
            className="w-full mt-2.5 flex items-center gap-1.5 rounded-2xl border border-[#FDE68A]/25 bg-white/5 p-1.5 backdrop-blur-sm"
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
              placeholder="Send a Live Greeting..."
              aria-label="Live greeting message"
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
        )}

        {/* ALL titles, wish counters, mode switchers, camera buttons, and CTAs sit cleanly BELOW the 9:16 viewport */}
        <section
          id="xmas-controls"
          ref={controlsSectionRef}
          className="w-full mt-4 scroll-mt-4 space-y-4"
        >
          {/* Invalid Spot Red X Alert */}
          {invalidSpotError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/60 bg-red-950/80 px-3.5 py-2.5 text-sm font-semibold text-red-200">
              <X className="w-5 h-5 text-red-400 shrink-0" />
              <span>Tap directly on the 4D card face to pin your wish.</span>
            </div>
          )}

          {/* Placement Prompt Banner */}
          {placingMode && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FDE68A]/50 bg-[#1E293B] px-3.5 py-2.5 text-xs sm:text-sm text-[#FEF3C7]">
              <span>Tap anywhere on the 4D card to pin your wish.</span>
              <button
                type="button"
                onClick={() => setPlacingMode(false)}
                className="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-semibold hover:bg-white/20"
              >
                Cancel
              </button>
            </div>
          )}

          {/* 4 Compact Camera Preset Pills */}
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'front', label: 'Front' },
                { id: 'angle', label: '3D Angle' },
                { id: 'zoom', label: 'Zoom In' },
                { id: 'back', label: 'Back Card' },
              ] as const
            ).map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => setCameraPreset({ view: view.id, nonce: Date.now() })}
                className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-[#E2E8F0] transition-colors"
              >
                {view.label}
              </button>
            ))}
          </div>

          {/* Title & Wish Counter */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-base font-bold text-[#FEF3C7]">
                {isLiveSpace && space
                  ? `${space.ownerName}'s ${activeOccasionCfg.label}`
                  : `${activeOccasionCfg.label} • ${MODE_LABELS[draftMode]}`}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FDE68A]/15 text-xs font-semibold text-[#FDE68A] shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {wishes.length} {wishes.length === 1 ? 'Wish' : 'Wishes'}
                </span>
              </span>
            </div>
            <p className="text-xs text-[#CBD5E1]">
              Drag to inspect in 360° • Pinch/scroll to zoom • Auto-deletes 48h after creation
            </p>
          </div>

          {/* LIVE SPACE (/xmas/:id) INTERACTIVE CTAs & SHARE */}
          {isLiveSpace && space && !spaceExpired && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setPlacingMode(true)}
                className={`w-full min-h-[48px] rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors ${
                  space.mode === 'tree'
                    ? 'bg-[#15803D] hover:bg-[#166534]'
                    : 'bg-[#B45309] hover:bg-[#92400E]'
                }`}
              >
                {space.mode === 'tree' ? <Gift className="w-5 h-5" /> : <Star className="w-5 h-5" />}
                <span>
                  {space.mode === 'tree' ? 'Pin a Gift on the 4D Card' : 'Pin Your Wish to the Wall'}
                </span>
              </button>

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
                  Create your own 4D Greeting link
                </Link>
              </div>
            </div>
          )}

          {/* CREATE / TRY (/xmas) CONTROLS */}
          {!isLiveSpace && (
            <form onSubmit={handleCreateSpace} className="space-y-4">
              {/* 2-Column Mode Switcher */}
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'tree', label: '4D Greet', icon: Sparkles },
                    { id: 'nativity', label: '4D Wishes', icon: Star },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = draftMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectXmasMode(item.id)}
                      className={`min-h-[54px] p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-colors ${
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

              {/* Horizontal Scrollable Occasion Template Picker */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#CBD5E1]">Occasion Template</span>
                <div className="flex gap-2 overflow-x-auto pb-1.5 -mx-1 px-1">
                  {OCCASIONS.map((occ) => {
                    const selected = draftOccasion === occ.id;
                    return (
                      <button
                        key={occ.id}
                        type="button"
                        onClick={() => setDraftOccasion(occ.id)}
                        className={`shrink-0 px-3 py-2 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors ${
                          selected
                            ? 'border-[#FDE68A] bg-[#FDE68A]/20 text-[#FEF3C7]'
                            : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {occ.emblem} {occ.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* To (Recipient Name) */}
              <div className="space-y-1.5">
                <label htmlFor="xmasRecipientName" className="block text-xs font-semibold text-[#CBD5E1]">
                  To (Recipient Name)
                </label>
                <input
                  id="xmasRecipientName"
                  type="text"
                  maxLength={80}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Dear Friend"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FDE68A]"
                />
              </div>

              {/* From (Your Name) */}
              <div className="space-y-1.5">
                <label htmlFor="xmasOwnerName" className="block text-xs font-semibold text-[#CBD5E1]">
                  From (Your Name)
                </label>
                <input
                  id="xmasOwnerName"
                  type="text"
                  maxLength={80}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Samuel"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FDE68A]"
                />
              </div>

              {/* Message Inside the Box (4D Greet) */}
              {draftMode === 'tree' && (
                <div className="space-y-1.5">
                  <label htmlFor="xmasGiftMessage" className="block text-xs font-semibold text-[#CBD5E1]">
                    Message Inside the Box (Optional)
                  </label>
                  <textarea
                    id="xmasGiftMessage"
                    rows={2}
                    maxLength={240}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Write a warm surprise note revealed when the gift opens..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FDE68A]"
                  />
                  <div className="text-right text-[11px] text-slate-400">
                    {giftMessage.length}/240
                  </div>
                </div>
              )}

              {/* 2-Option Visual Selector (Auto-Generated 3D World vs Optional Upload) */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-[#CBD5E1]">
                  {draftMode === 'tree' ? 'Gift Visual' : 'Wishes Wall Visual'}
                </span>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUseCustomUpload(false);
                      setDraftPhotos((prev) => ({ ...prev, [draftMode]: null }));
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between transition-colors ${
                      !useCustomUpload && !activeDraftPhoto
                        ? 'border-[#FDE68A] bg-[#FDE68A]/20 text-[#FEF3C7]'
                        : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span>
                      {draftMode === 'tree'
                        ? '✨ Auto-Generated 4D Gift (Instant • Free)'
                        : '✨ Auto-Generated 4D Wall (Instant • Free)'}
                    </span>
                    {!useCustomUpload && !activeDraftPhoto && (
                      <Check className="w-4 h-4 text-[#FDE68A] shrink-0" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseCustomUpload(true)}
                    className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between transition-colors ${
                      useCustomUpload || Boolean(activeDraftPhoto)
                        ? 'border-[#FDE68A] bg-[#FDE68A]/20 text-[#FEF3C7]'
                        : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span>📎 Upload Photo / GIF (Optional)</span>
                    {(useCustomUpload || Boolean(activeDraftPhoto)) && (
                      <Check className="w-4 h-4 text-[#FDE68A] shrink-0" />
                    )}
                  </button>
                </div>

                {/* Compact Optional Uploader (only shown when Upload Photo / GIF is selected) */}
                {(useCustomUpload || Boolean(activeDraftPhoto)) && (
                  <div className="space-y-2 rounded-xl border border-white/15 bg-white/5 p-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2.5">
                      <div className="w-12 h-12 rounded-lg overflow-hidden border border-white/20 bg-[#050814] shrink-0 flex items-center justify-center">
                        {activeDraftPhoto?.dataUrl || previewFallback ? (
                          <img
                            src={activeDraftPhoto?.dataUrl || previewFallback || ''}
                            alt="Template preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-lg">{activeOccasionCfg.emblem}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={compressingPhoto}
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 min-h-[46px] px-3.5 rounded-xl border-2 border-dashed border-[#FDE68A]/70 bg-[#FDE68A]/10 hover:bg-[#FDE68A]/15 text-xs font-semibold text-[#FEF3C7] flex items-center justify-center gap-2 transition-colors"
                      >
                        {compressingPhoto ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Processing...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4 shrink-0" />
                            <span className="truncate">
                              {activeDraftPhoto
                                ? `Change File (${activeDraftPhoto.kb} KB)`
                                : 'Choose Photo or GIF'}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      JPEG / PNG / WebP (&le; 120 KB) • Animated GIF (&le; 500 KB)
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoCutout}
                          onChange={(e) => setAutoCutout(e.target.checked)}
                          className="rounded accent-[#D97706]"
                        />
                        <span>Auto Background Cutout</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleResetPhoto}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#FDE68A]/90 hover:text-[#FEF3C7] underline underline-offset-4"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Remove &amp; Use Auto 4D</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={creatingSpace || compressingPhoto}
                className="w-full min-h-[50px] px-5 rounded-xl bg-gradient-to-r from-[#B45309] via-[#D97706] to-[#B45309] hover:brightness-110 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                {creatingSpace ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Creating 4D Link...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Create My 4D Link &amp; Invite Friends</span>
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
                {activeMode === 'tree' ? 'Pin a Gift on the 4D Card' : 'Pin Your Wish'}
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
              <span className="block text-xs font-semibold text-slate-300">Choose Charm</span>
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
                placeholder="Write your wish (max 240 chars)..."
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
              <span>{submittingWish ? 'Saving...' : 'Save & Pin in 4D'}</span>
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
                {activeMode === 'tree' ? 'Pinned Gift' : 'Pinned Wish'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedWish(null)}
                className="p-1 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeMode === 'tree' && activeOccasion === 'christmas' && !isTreeUnlocked ? (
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
