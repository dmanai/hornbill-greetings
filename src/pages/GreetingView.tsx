import React, { useEffect, useState } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { IntroThemeArtwork } from '../components/IntroThemeArtwork';

type ThemeId = 'christmas' | 'newyear' | 'birthday' | 'anniversary' | 'rip';

interface ThemeConfig {
  id: ThemeId;
  label: string;
  cardBg: string;
  borderColor: string;
  secondaryBorder: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  defaultTitle: string;
  defaultMessage: string;
  closingLabel: string;
  isRip: boolean;
}

const THEMES: Record<ThemeId, ThemeConfig> = {
  christmas: {
    id: 'christmas',
    label: 'Christmas',
    cardBg: '#FFFDF9',
    borderColor: '#15803D',
    secondaryBorder: '#991B1B',
    accentColor: '#15803D',
    badgeBg: '#DCFCE7',
    badgeText: '#166534',
    defaultTitle: 'Merry Christmas',
    defaultMessage:
      'Wishing you peace, warmth, and joyful moments with loved ones this Christmas season.',
    closingLabel: 'Christmas Greeting from',
    isRip: false
  },
  newyear: {
    id: 'newyear',
    label: 'New Year',
    cardBg: '#FFFDF7',
    borderColor: '#B45309',
    secondaryBorder: '#D97706',
    accentColor: '#B45309',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    defaultTitle: 'Happy New Year',
    defaultMessage:
      'May the coming year bring good health, new blessings, and bright moments every day.',
    closingLabel: 'New Year Wishes from',
    isRip: false
  },
  birthday: {
    id: 'birthday',
    label: 'Birthday',
    cardBg: '#FFFDF8',
    borderColor: '#C2410C',
    secondaryBorder: '#D97706',
    accentColor: '#C2410C',
    badgeBg: '#FFEDD5',
    badgeText: '#9A3412',
    defaultTitle: 'Happy Birthday',
    defaultMessage:
      'Wishing you a wonderful year ahead filled with happiness, laughter, and good health.',
    closingLabel: 'Birthday Wishes from',
    isRip: false
  },
  anniversary: {
    id: 'anniversary',
    label: 'Anniversary',
    cardBg: '#FFFBF9',
    borderColor: '#881337',
    secondaryBorder: '#B45309',
    accentColor: '#881337',
    badgeBg: '#FFE4E6',
    badgeText: '#881337',
    defaultTitle: 'Happy Anniversary',
    defaultMessage:
      'Celebrating your love and the beautiful journey you share together.',
    closingLabel: 'Anniversary Wishes from',
    isRip: false
  },
  rip: {
    id: 'rip',
    label: 'In Loving Memory',
    cardBg: '#FAF8F5',
    borderColor: '#78716C',
    secondaryBorder: '#92400E',
    accentColor: '#57534E',
    badgeBg: '#E7E2DA',
    badgeText: '#44403C',
    defaultTitle: 'In Loving Memory',
    defaultMessage:
      'With deepest sympathy and prayers. May their soul rest in eternal peace.',
    closingLabel: 'Memorial Tribute from',
    isRip: true
  }
};

const THEME_LIST: ThemeConfig[] = Object.values(THEMES);

interface GreetingRecord {
  mode?: 'quick' | 'card916' | 'upload' | 'quickMaker' | 'upload916';
  themeId?: ThemeId;
  theme?: ThemeId;
  recipientName?: string;
  recipient?: string;
  title?: string;
  message?: string;
  senderName?: string;
  sender?: string;
  imageDataUrl?: string | null;
  expiresAt?: { toMillis?: () => number } | number | null;
}

const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyC5n8vp6BXHJzYHylataBmv2lSQ-TlbQek',
  authDomain: 'hornbill-greetings.firebaseapp.com',
  projectId: 'hornbill-greetings',
  appId: '1:460174037655:web:4660e6fe6aabd281cd4fd2'
};

function getFirestoreDb() {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY || DEFAULT_FIREBASE_CONFIG.apiKey;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || DEFAULT_FIREBASE_CONFIG.authDomain;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_CONFIG.projectId;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID || DEFAULT_FIREBASE_CONFIG.appId;

  if (!apiKey || !projectId) return null;

  const app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          apiKey,
          authDomain,
          projectId,
          appId
        });

  return getFirestore(app);
}

export const GreetingView: React.FC = () => {
  const pathParts =
    typeof window !== 'undefined'
      ? window.location.pathname.split('/').filter(Boolean)
      : [];
  const id = pathParts[0] === 'g' && pathParts[1] ? pathParts[1] : null;
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const queryTheme = (searchParams.get('t') || 'christmas').toLowerCase() as ThemeId;

  const [greeting, setGreeting] = useState<GreetingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadGreeting() {
      if (!id) {
        const demoTheme = THEMES[queryTheme] || THEMES.christmas;
        setGreeting({
          mode: 'quickMaker',
          themeId: demoTheme.id,
          recipient: 'Dear Friend',
          title: demoTheme.defaultTitle,
          message: demoTheme.defaultMessage,
          sender: 'Our Family'
        });
        setLoading(false);
        return;
      }

      const db = getFirestoreDb();
      if (!db) {
        setErrorMsg('Firebase is not configured. Please add VITE_FIREBASE_* keys.');
        setLoading(false);
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'greetings', id));
        if (!active) return;

        if (!snap.exists()) {
          setErrorMsg('This greeting card was not found or has expired.');
          setLoading(false);
          return;
        }

        const data = snap.data() as GreetingRecord;
        const expiresAtMs =
          typeof (data.expiresAt as { toMillis?: () => number })?.toMillis === 'function'
            ? (data.expiresAt as { toMillis: () => number }).toMillis()
            : typeof data.expiresAt === 'number'
            ? data.expiresAt
            : null;

        if (expiresAtMs && Date.now() > expiresAtMs) {
          setErrorMsg('This 15-day greeting link has expired.');
          setLoading(false);
          return;
        }

        setGreeting(data);
      } catch {
        if (active) {
          setErrorMsg('Unable to load greeting card right now.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadGreeting();
    return () => {
      active = false;
    };
  }, [id, queryTheme]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E2D7C5] border-t-[#B45309]" />
          <p className="text-base font-bold text-[#2C221E]">Opening your card...</p>
        </div>
      </div>
    );
  }

  if (errorMsg || !greeting) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-3xl border border-[#E2D7C5] bg-[#FAF6F0] p-7 text-center space-y-5 shadow-sm">
          <h1 className="text-2xl font-extrabold text-[#1C1917]">
            {errorMsg || 'Unable to load greeting'}
          </h1>
          <a
            href="/"
            className="min-h-[52px] w-full inline-flex items-center justify-center rounded-2xl bg-[#B45309] px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-[#92400E] transition"
          >
            Create Your Own Free Greeting
          </a>
        </div>
      </div>
    );
  }

  const resolvedThemeKey = (greeting.themeId || greeting.theme || queryTheme) as ThemeId;
  const theme: ThemeConfig = THEMES[resolvedThemeKey] || THEMES.christmas;
  const rawRecipient = (greeting.recipientName || greeting.recipient || '').trim();
  const rawSender = (greeting.senderName || greeting.sender || '').trim();
  const displayRecipient =
    rawRecipient || (theme.isRip ? 'Beloved Soul' : 'Dear Friend');
  const displayTitle = greeting.title?.trim() || theme.defaultTitle;
  const displayMessage = greeting.message?.trim() || theme.defaultMessage;
  const displaySender = rawSender || 'Our Family';

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#FAF7F2] text-[#1C1917]">
      {/* 3D Pop-Up Flash Card Intro */}
      {showIntro && (
        <div
          onClick={() => setShowIntro(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAF7F2]/95 p-4 backdrop-blur-sm cursor-pointer"
        >
          <div
            className="w-full max-w-sm rounded-3xl p-2 shadow-2xl transition-transform duration-500"
            style={{
              backgroundColor: theme.cardBg,
              border: `2.5px solid ${theme.borderColor}`
            }}
          >
            <div
              className="relative overflow-hidden rounded-2xl px-6 py-7 text-center space-y-5"
              style={{
                border: `1.5px solid ${theme.secondaryBorder}66`,
                background: `linear-gradient(165deg, ${theme.cardBg} 0%, ${theme.badgeBg}66 52%, #EFE9DF 100%)`
              }}
            >
              {/* Subtle Corner Flourishes */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-2.5 h-5 w-5 rounded-tl-lg border-t-2 border-l-2"
                style={{ borderColor: `${theme.secondaryBorder}66` }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 right-2.5 h-5 w-5 rounded-tr-lg border-t-2 border-r-2"
                style={{ borderColor: `${theme.secondaryBorder}66` }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 left-2.5 h-5 w-5 rounded-bl-lg border-b-2 border-l-2"
                style={{ borderColor: `${theme.secondaryBorder}66` }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2.5 right-2.5 h-5 w-5 rounded-br-lg border-b-2 border-r-2"
                style={{ borderColor: `${theme.secondaryBorder}66` }}
              />

              <IntroThemeArtwork themeId={theme.id} position="top" />

              <h2
                className="font-serif text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight break-words"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  color: theme.isRip ? '#2C221E' : theme.borderColor
                }}
              >
                {theme.defaultTitle}
              </h2>

              <div className="space-y-1.5 pt-1">
                <p className="text-sm font-medium text-[#786B63]">
                  {theme.closingLabel}
                </p>
                <div className="flex items-center justify-center gap-2.5 text-[#D97706]">
                  <span className="h-px w-8 bg-[#D97706]/50" />
                  <span className="text-xs">✦</span>
                  <span className="h-px w-8 bg-[#D97706]/50" />
                </div>
                <p
                  className="font-serif italic text-2xl sm:text-3xl font-bold text-[#1C1917] leading-snug break-words"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  {displaySender}
                </p>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowIntro(false);
                }}
                style={{ backgroundColor: theme.isRip ? theme.borderColor : '#15803D' }}
                className="min-h-[52px] w-full rounded-2xl px-5 py-3 text-base font-bold text-white shadow-md"
              >
                {theme.isRip ? 'Tap to View Tribute' : 'Tap to View Message'} →
              </button>

              <IntroThemeArtwork themeId={theme.id} position="bottom" />
            </div>
          </div>
        </div>
      )}

      {/* ABOVE THE FOLD: Full-Screen 9:16 Card ONLY (fills entire mobile viewport) */}
      <section className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-3 py-3">
        {(greeting.mode === 'card916' || greeting.mode === 'upload' || greeting.mode === 'upload916') && greeting.imageDataUrl ? (
          <article
            className="relative mx-auto flex w-full max-w-[430px] h-[calc(100dvh-24px)] max-h-[840px] flex-col overflow-hidden rounded-3xl shadow-xl aspect-[9/16]"
            style={{
              backgroundColor: theme.cardBg,
              border: `3px solid ${theme.borderColor}`
            }}
          >
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              aria-label="Replay 3D Intro"
              className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full border border-[#E2D7C5]/80 bg-[#FAF6F0]/90 px-3 py-1.5 text-xs font-bold text-[#2C221E] shadow-sm backdrop-blur-xs hover:bg-[#F3ECE1] transition"
            >
              <span>↻</span>
              <span>3D</span>
            </button>

            <div className="relative flex-1 w-full overflow-hidden bg-[#F3ECE1]">
              <img
                src={greeting.imageDataUrl}
                alt="Personalised 9:16 Greeting Card"
                className="h-full w-full object-cover"
              />
            </div>

            {(rawRecipient || greeting.message || rawSender) && (
              <div
                className="shrink-0 border-t px-5 py-4 space-y-1 text-center"
                style={{
                  backgroundColor: theme.cardBg,
                  borderColor: `${theme.borderColor}33`
                }}
              >
                {rawRecipient && (
                  <p
                    className="text-xs font-extrabold uppercase tracking-wider"
                    style={{ color: theme.accentColor }}
                  >
                    {theme.isRip ? 'In Loving Memory Of ' : 'For '}
                    {rawRecipient}
                  </p>
                )}
                {greeting.message && (
                  <p className="text-sm text-[#2C221E] leading-snug line-clamp-3 whitespace-pre-line">
                    {greeting.message}
                  </p>
                )}
                {rawSender && (
                  <p className="pt-1 text-xs font-bold text-[#1C1917]">— {rawSender}</p>
                )}
              </div>
            )}
          </article>
        ) : (
          <article
            className="relative mx-auto flex w-full max-w-[430px] h-[calc(100dvh-24px)] max-h-[840px] flex-col justify-between overflow-hidden rounded-3xl p-3.5 shadow-xl aspect-[9/16]"
            style={{
              backgroundColor: theme.cardBg,
              border: `3px solid ${theme.borderColor}`
            }}
          >
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              aria-label="Replay 3D Intro"
              className="absolute top-5 right-5 z-10 inline-flex items-center gap-1 rounded-full border border-[#E2D7C5] bg-[#FAF6F0]/90 px-3 py-1.5 text-xs font-bold text-[#2C221E] shadow-xs backdrop-blur-xs hover:bg-[#F3ECE1] transition"
            >
              <span>↻</span>
              <span>3D</span>
            </button>

            <div
              className="flex h-full w-full flex-col justify-between rounded-2xl px-6 py-8 text-center"
              style={{
                border: `1.5px solid ${theme.secondaryBorder}55`,
                background: `linear-gradient(180deg, ${theme.cardBg} 0%, #FAF6F0 100%)`
              }}
            >
              <div className="flex flex-col items-center space-y-3 pt-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-wider"
                  style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
                >
                  {theme.label}
                </span>
                <div
                  className="flex items-center justify-center gap-3 text-xl"
                  style={{ color: theme.accentColor }}
                >
                  <span>✦</span>
                  <span
                    className="h-px w-14"
                    style={{ backgroundColor: `${theme.borderColor}55` }}
                  />
                  <span>★</span>
                  <span
                    className="h-px w-14"
                    style={{ backgroundColor: `${theme.borderColor}55` }}
                  />
                  <span>✦</span>
                </div>
              </div>

              <div className="my-auto flex flex-col items-center justify-center space-y-5 py-3">
                {greeting.imageDataUrl && (
                  <div
                    className="h-40 w-40 overflow-hidden rounded-2xl border-2 shadow-sm"
                    style={{ borderColor: theme.borderColor }}
                  >
                    <img
                      src={greeting.imageDataUrl}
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

                <h1 className="text-4xl font-extrabold tracking-tight text-[#1C1917] leading-tight">
                  {displayTitle}
                </h1>

                <div
                  className="w-full rounded-2xl px-5 py-5"
                  style={{
                    backgroundColor: 'rgba(255, 253, 249, 0.9)',
                    border: `1px solid ${theme.borderColor}28`
                  }}
                >
                  <p className="text-base font-medium text-[#2C221E] leading-relaxed whitespace-pre-line">
                    {displayMessage}
                  </p>
                </div>
              </div>

              <div
                className="pt-4 border-t space-y-1"
                style={{ borderColor: `${theme.borderColor}30` }}
              >
                <p className="text-xs font-semibold text-[#786B63]">
                  {theme.closingLabel}
                </p>
                <p className="text-lg font-extrabold text-[#1C1917]">
                  {displaySender}
                </p>
              </div>
            </div>
          </article>
        )}
      </section>

      {/* BELOW THE FOLD ONLY: Create CTA, Occasion Quick-Links & Ecosystem Backlinks */}
      <main className="mx-auto w-full max-w-md px-4 pt-6 pb-10 space-y-5">
        <section className="rounded-3xl border border-[#E2D7C5] bg-[#FAF6F0] p-5 text-center space-y-4 shadow-xs">
          <p className="text-base font-bold text-[#2C221E]">
            Send a warm 9:16 greeting to someone special
          </p>

          <a
            href="/"
            className="min-h-[52px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B45309] px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-[#92400E] transition"
          >
            <span>✦ Create Your Own Free Greeting</span>
          </a>

          <div className="pt-2 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#786B63]">
              Quick Create by Occasion
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {THEME_LIST.map((t) => (
                <a
                  key={t.id}
                  href={`/?t=${t.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E2D7C5] bg-white px-3.5 py-1.5 text-xs font-bold text-[#2C221E] hover:border-[#B45309] hover:text-[#B45309] transition"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: t.borderColor }}
                  />
                  <span>{t.label}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <footer className="rounded-3xl border border-[#E2D7C5] bg-[#FAF6F0]/80 p-4 text-center space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#786B63]">
            More from Hornbill AI Studio
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
            <a
              href="https://hornbillaistudio.in"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-[#E2D7C5] bg-white px-3 py-2 text-[#1C1917] hover:border-[#B45309] hover:text-[#B45309] transition"
            >
              Hornbill AI Studio
            </a>
            <a
              href="https://sky.hornbillaistudio.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-[#E2D7C5] bg-white px-3 py-2 text-[#1C1917] hover:border-[#B45309] hover:text-[#B45309] transition"
            >
              Sky
            </a>
            <a
              href="https://smartboardai.ai.studio"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-[#E2D7C5] bg-white px-3 py-2 text-[#1C1917] hover:border-[#B45309] hover:text-[#B45309] transition"
            >
              SmartBoard AI
            </a>
          </div>
          <p className="text-[11px] font-medium text-[#786B63]">
            Powered by Hornbill AI Studio • Active for 15 days
          </p>
        </footer>
      </main>
    </div>
  );
};

export default GreetingView;