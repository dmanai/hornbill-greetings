import { useEffect, useMemo, useRef, useState } from 'react';
import { OCCASION_MAP } from '../../lib/occasions';
import type { OccasionId, XmasMode, XmasPoint3D, XmasWishDocument } from '../../types/xmas';

export interface CameraPresetCommand {
  view: 'front' | 'angle' | 'zoom' | 'back';
  nonce: number;
}

export interface ValidSpotPayload {
  yNorm: number;
  angle: number;
  pos3D: XmasPoint3D;
}

interface Christmas3DStageProps {
  mode: XmasMode;
  occasion: OccasionId;
  ownerName: string;
  recipientName?: string;
  wishes: XmasWishDocument[];
  photoDataUrl?: string;
  autoCutout: boolean;
  cameraPreset: CameraPresetCommand | null;
  placingMode: boolean;
  isMidnightUnlocked: boolean;
  isGiftUnwrapped: boolean;
  isInsideDome: boolean;
  celebrationNonce?: number;
  gyroOffset?: { x: number; y: number };
  onUnwrapGift?: () => void;
  onTapLockedBox?: () => void;
  onValidSpotPick: (spot: ValidSpotPayload) => void;
  onInvalidSpot: () => void;
  onSelectWish: (wish: XmasWishDocument) => void;
}

function getGiftAssetCandidates(occasion: OccasionId): string[] {
  const key =
    occasion === 'christmas'
      ? 'christmas'
      : occasion === 'new_year'
        ? 'newyear'
        : occasion === 'birthday'
          ? 'birthday'
          : occasion === 'eid'
            ? 'eid'
            : 'default';

  const candidates = [
    `/gifts/${key}.gif`,
    `/gifts/${key}.webp.gif`,
    '/gifts/default.gif',
    '/gifts/default.webp.gif',
  ];
  return Array.from(new Set(candidates));
}

function getCoverGradient(occasion: OccasionId): string {
  switch (occasion) {
    case 'christmas':
      return 'linear-gradient(145deg, #123828 0%, #0A241A 52%, #1A130E 100%)';
    case 'new_year':
      return 'linear-gradient(145deg, #141A3B 0%, #0D1024 55%, #1A1510 100%)';
    case 'birthday':
      return 'linear-gradient(145deg, #3B182C 0%, #210F1A 55%, #16100C 100%)';
    case 'eid':
      return 'linear-gradient(145deg, #0A382E 0%, #07221C 55%, #12100C 100%)';
    default:
      return 'linear-gradient(145deg, #2B1B14 0%, #17110D 55%, #0E0B09 100%)';
  }
}

const BOKEH_ORBS = [
  { left: '14%', top: '18%', size: 84, opacity: 0.24, delay: '0s', dur: '7s' },
  { left: '78%', top: '22%', size: 68, opacity: 0.2, delay: '1.2s', dur: '8.5s' },
  { left: '24%', top: '68%', size: 96, opacity: 0.16, delay: '0.6s', dur: '9s' },
  { left: '82%', top: '62%', size: 58, opacity: 0.22, delay: '2.1s', dur: '7.5s' },
  { left: '52%', top: '38%', size: 112, opacity: 0.14, delay: '1.6s', dur: '10s' },
  { left: '42%', top: '82%', size: 52, opacity: 0.18, delay: '0.4s', dur: '8s' },
];

export function Christmas3DStage({
  mode,
  occasion,
  ownerName,
  recipientName,
  photoDataUrl,
  cameraPreset,
  placingMode,
  isGiftUnwrapped,
  isInsideDome,
  gyroOffset,
  onUnwrapGift,
  onTapLockedBox,
  onValidSpotPick,
}: Christmas3DStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [fallbackIdx, setFallbackIdx] = useState(0);
  const [showBackCard, setShowBackCard] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number; t: number } | null>(
    null
  );

  const occasionCfg = OCCASION_MAP[occasion] || OCCASION_MAP.christmas;
  const greetingText = occasionCfg.title.endsWith('!')
    ? occasionCfg.title
    : `${occasionCfg.title}!`;

  const assetCandidates = useMemo(() => getGiftAssetCandidates(occasion), [occasion]);

  // Reset fallback index whenever occasion or uploaded photo changes
  useEffect(() => {
    setFallbackIdx(0);
  }, [occasion, photoDataUrl]);

  // Respond to camera presets (Front, 3D Angle, Zoom In, Back Card)
  useEffect(() => {
    if (!cameraPreset) return;
    if (cameraPreset.view === 'back') {
      setShowBackCard(true);
      setDragOffset({ x: 0, y: 0 });
    } else if (cameraPreset.view === 'angle') {
      setShowBackCard(false);
      setDragOffset({ x: 0.72, y: -0.22 });
    } else if (cameraPreset.view === 'zoom') {
      setShowBackCard(false);
      setDragOffset({ x: 0, y: 0 });
    } else {
      setShowBackCard(false);
      setDragOffset({ x: 0, y: 0 });
    }
  }, [cameraPreset]);

  const activeMediaSrc = photoDataUrl || assetCandidates[Math.min(fallbackIdx, assetCandidates.length - 1)];
  const isRevealed = mode === 'nativity' || isGiftUnwrapped;
  const zoomScale = cameraPreset?.view === 'zoom' && isRevealed ? 1.12 : isInsideDome ? 1.07 : 1.02;

  const tiltX = Math.max(-1, Math.min(1, (gyroOffset?.x ?? 0) + dragOffset.x));
  const tiltY = Math.max(-1, Math.min(1, (gyroOffset?.y ?? 0) + dragOffset.y));
  const rotateYDeg = tiltX * (isInsideDome ? 11 : 7);
  const rotateXDeg = -tiltY * (isInsideDome ? 8 : 5);
  const shiftX = tiltX * (isInsideDome ? 16 : 8);
  const shiftY = tiltY * (isInsideDome ? 12 : 6);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ox: dragOffset.x,
      oy: dragOffset.y,
      t: performance.now(),
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setDragOffset({
      x: Math.max(-1, Math.min(1, dragStartRef.current.ox + dx / 180)),
      y: Math.max(-1, Math.min(1, dragStartRef.current.oy + dy / 200)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    setIsDragging(false);
    if (!start) return;

    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    const elapsed = performance.now() - start.t;
    if (dist > 8 || elapsed > 360) return;

    // Tap on wrapped cover triggers strict 2-step unlock
    if (mode === 'tree' && !isGiftUnwrapped) {
      if (!isInsideDome) {
        onTapLockedBox?.();
      } else {
        onUnwrapGift?.();
      }
      return;
    }

    // Tap to pin wish when placingMode is active
    if (placingMode && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = 1 - ((e.clientY - rect.top) / rect.height) * 2;
      onValidSpotPick({
        yNorm: Math.max(0.05, Math.min(0.95, (ny + 1) * 0.5)),
        angle: Math.atan2(nx, 1),
        pos3D: {
          x: Number(nx.toFixed(3)),
          y: Number(ny.toFixed(3)),
          z: 0.35,
        },
      });
    }
  };

  const toName = recipientName?.trim();
  const fromName = ownerName.trim() || 'Friend';

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative w-full h-full overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
      style={{
        perspective: '1100px',
        background: getCoverGradient(occasion),
      }}
    >
      {/* 3D Parallax Media Layer (Curated /gifts/*.gif or Uploaded Photo/GIF) */}
      <div
        className="absolute inset-0 transition-opacity duration-700 ease-out"
        style={{
          opacity: isRevealed ? 1 : 0,
          transform: `translate3d(${shiftX}px, ${shiftY}px, 0) rotateX(${rotateXDeg}deg) rotateY(${rotateYDeg}deg) scale(${zoomScale})`,
          transition: isDragging
            ? 'opacity 700ms ease-out'
            : 'opacity 700ms ease-out, transform 240ms ease-out',
        }}
      >
        {showBackCard ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-[#1B1510] via-[#120E0B] to-[#221911] border border-[#D4AF37]/40">
            <span className="text-2xl text-[#D4AF37] mb-3">✦</span>
            <h2
              className="text-2xl font-bold text-[#FEF3C7]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {occasionCfg.label}
            </h2>
            {toName && (
              <div className="mt-4">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">For</p>
                <p className="text-lg font-bold text-white">{toName}</p>
              </div>
            )}
            <div className="mt-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF37]">From</p>
              <p className="text-lg font-bold text-white">{fromName}</p>
            </div>
            <div className="w-20 h-px bg-[#D4AF37]/60 my-5" />
            <p className="text-[11px] font-bold tracking-[0.22em] text-[#FDE68A]">
              HORNBILL AI STUDIO
            </p>
          </div>
        ) : (
          <img
            src={activeMediaSrc}
            alt={occasionCfg.label}
            draggable={false}
            onError={() => {
              if (!photoDataUrl && fallbackIdx < assetCandidates.length - 1) {
                setFallbackIdx((i) => i + 1);
              }
            }}
            className="w-full h-full object-cover"
          />
        )}

        {/* Warm luxury vignette for crisp text readability */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(10,8,6,0.42) 0%, rgba(10,8,6,0.06) 34%, rgba(10,8,6,0.12) 66%, rgba(10,8,6,0.58) 100%)',
          }}
        />
      </div>

      {/* Soft Floating Warm Golden Bokeh Overlay (zero heavy snow clutter) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {BOKEH_ORBS.map((orb, idx) => (
          <div
            key={idx}
            className="absolute rounded-full animate-pulse"
            style={{
              left: orb.left,
              top: orb.top,
              width: `${orb.size}px`,
              height: `${orb.size}px`,
              opacity: orb.opacity,
              transform: `translate3d(${tiltX * (10 + idx * 3)}px, ${tiltY * (8 + idx * 2)}px, 0)`,
              background:
                'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(212,175,55,0.28) 55%, rgba(0,0,0,0) 75%)',
              animationDelay: orb.delay,
              animationDuration: orb.dur,
            }}
          />
        ))}
      </div>

      {/* Revealed Luxury Gold Serif Greeting Title */}
      {isRevealed && !showBackCard && (
        <div
          className={`pointer-events-none absolute inset-x-4 z-10 text-center ${
            mode === 'nativity' ? 'top-14' : 'top-16'
          }`}
        >
          <h2
            className="text-3xl sm:text-[34px] font-bold italic leading-tight text-[#FEF3C7]"
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              textShadow: '0 2px 18px rgba(212,175,55,0.75), 0 4px 26px rgba(0,0,0,0.65)',
            }}
          >
            {greetingText}
          </h2>
          {mode === 'nativity' && (
            <p className="mt-1 text-xs font-semibold tracking-wide text-[#FDE68A] drop-shadow">
              {toName ? `Live Wishes for ${toName}` : `${fromName}'s Live Wishes Wall`}
            </p>
          )}
        </div>
      )}

      {/* Sleek Matte Luxury Gift Cover State (4D Greet before opening) */}
      {mode === 'tree' && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center transition-all duration-700 ease-out"
          style={{
            background: getCoverGradient(occasion),
            opacity: isGiftUnwrapped ? 0 : 1,
            transform: isGiftUnwrapped
              ? 'scale(1.06) translateY(-16px)'
              : `translate3d(${shiftX * 0.6}px, ${shiftY * 0.6}px, 0) rotateX(${rotateXDeg * 0.6}deg) rotateY(${rotateYDeg * 0.6}deg)`,
            pointerEvents: isGiftUnwrapped ? 'none' : 'auto',
          }}
        >
          {/* Matte hairline border */}
          <div className="pointer-events-none absolute inset-5 rounded-xl border border-[#D4AF37]/35" />

          {/* Vertical Gold-Foil Ribbon Accent */}
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 shadow-[0_0_24px_rgba(212,175,55,0.3)]"
            style={{
              background:
                'linear-gradient(90deg, #9C7A1F 0%, #F4D26A 38%, #FFF3B0 50%, #D4AF37 64%, #8E6D18 100%)',
            }}
          />

          {/* Horizontal Gold-Foil Ribbon Accent */}
          <div
            className="pointer-events-none absolute inset-x-0 top-[44%] -translate-y-1/2 h-8 shadow-[0_0_24px_rgba(212,175,55,0.3)]"
            style={{
              background:
                'linear-gradient(180deg, #9C7A1F 0%, #F4D26A 38%, #FFF3B0 50%, #D4AF37 64%, #8E6D18 100%)',
            }}
          />

          {/* Center Gold-Foil Seal Emblem */}
          <div
            className="relative z-10 w-24 h-24 rounded-full flex items-center justify-center shadow-[0_8px_32px_rgba(0,0,0,0.55)] border-2 border-[#FEF3C7]/75"
            style={{
              top: '-6%',
              background:
                'radial-gradient(circle at 35% 30%, #FFF3B0 0%, #D4AF37 52%, #8C6A14 100%)',
            }}
          >
            <span className="text-3xl drop-shadow">{occasionCfg.emblem}</span>
          </div>

          <p
            className="relative z-10 mt-2 text-lg font-bold italic text-[#FEF3C7] drop-shadow"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {occasionCfg.label}
          </p>
        </div>
      )}
    </div>
  );
}
