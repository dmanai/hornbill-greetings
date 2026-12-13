import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { GreetingRecord } from '../types/greeting';
import { THEMES, THEME_LIST, ThemeId } from '../config/themes';
import { GreetingCardPreview } from '../components/GreetingCardPreview';
import { FlashCardIntro } from '../components/FlashCardIntro';

export const GreetingView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const queryTheme = (searchParams.get('t') || 'christmas') as ThemeId;

  const [greeting, setGreeting] = useState<GreetingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadGreeting() {
      if (!id) {
        setErrorMsg('Invalid greeting link.');
        setLoading(false);
        return;
      }

      if (!isFirebaseConfigured || !db) {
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
          typeof (data.expiresAt as any)?.toMillis === 'function'
            ? (data.expiresAt as any).toMillis()
            : typeof data.expiresAt === 'number'
            ? data.expiresAt
            : null;

        if (expiresAtMs && Date.now() > expiresAtMs) {
          setErrorMsg('This 15-day greeting link has expired.');
          setLoading(false);
          return;
        }

        setGreeting(data);
      } catch (err) {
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
  }, [id]);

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
          <Link
            to="/"
            className="min-h-[52px] w-full inline-flex items-center justify-center rounded-2xl bg-[#B45309] px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-[#92400E] transition"
          >
            Create Your Own Free Greeting
          </Link>
        </div>
      </div>
    );
  }

  const activeThemeId: ThemeId = THEMES[greeting.themeId]
    ? greeting.themeId
    : THEMES[queryTheme]
    ? queryTheme
    : 'christmas';

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#FAF7F2] text-[#1C1917] px-4 py-5">
      {showIntro && (
        <FlashCardIntro
          themeId={activeThemeId}
          sender={greeting.sender || 'Our Family'}
          onDismiss={() => setShowIntro(false)}
        />
      )}

      <main className="mx-auto w-full max-w-md space-y-5">
        {/* Replay 3D Intro Top Pill */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowIntro(true)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-[#E2D7C5] bg-[#FAF6F0] px-4 py-2 text-sm font-bold text-[#2C221E] shadow-2xs hover:bg-[#F3ECE1] transition"
          >
            <span>↻</span>
            <span>Replay 3D Intro</span>
          </button>
        </div>

        {/* Full 9:16 Greeting Card */}
        <GreetingCardPreview
          mode={greeting.mode || 'quickMaker'}
          themeId={activeThemeId}
          recipient={greeting.recipient || ''}
          title={greeting.title || ''}
          message={greeting.message || ''}
          sender={greeting.sender || ''}
          imageDataUrl={greeting.imageDataUrl}
        />

        {/* Viral Create-Your-Own CTA Card */}
        <section className="rounded-3xl border border-[#E2D7C5] bg-[#FAF6F0] p-5 text-center space-y-4 shadow-xs">
          <p className="text-base font-bold text-[#2C221E]">
            Send a warm 9:16 greeting to someone special
          </p>

          <Link
            to="/"
            className="min-h-[52px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B45309] px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-[#92400E] transition"
          >
            <span>✦ Create Your Own Free Greeting</span>
          </Link>

          {/* Theme Quick-Create Backlinks (Christmas, New Year, Birthday, Anniversary, RIP) */}
          <div className="pt-2 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#786B63]">
              Quick Create by Occasion
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {THEME_LIST.map((t) => (
                <Link
                  key={t.id}
                  to={`/?t=${t.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E2D7C5] bg-white px-3.5 py-1.5 text-xs font-bold text-[#2C221E] hover:border-[#B45309] hover:text-[#B45309] transition"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: t.borderColor }}
                  />
                  <span>{t.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Hornbill AI Studio & Dominion Ecosystem Backlinks */}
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
              href="https://dominion.hornbillaistudio.in"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-[#E2D7C5] bg-white px-3 py-2 text-[#1C1917] hover:border-[#B45309] hover:text-[#B45309] transition"
            >
              Dominion Core OS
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