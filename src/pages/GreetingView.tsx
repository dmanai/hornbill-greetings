import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { FlashCardIntro } from '../components/FlashCardIntro';
import { GreetingCardPreview } from '../components/GreetingCardPreview';
import { fetchGreetingById, type FetchGreetingResult } from '../lib/firebase';

export function GreetingView() {
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<FetchGreetingResult | null>(null);
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    let active = true;
    setResult(null);
    setShowIntro(true);

    if (!id) {
      setResult({ status: 'not_found' });
      return;
    }

    fetchGreetingById(id).then((res) => {
      if (active) {
        setResult(res);
      }
    });

    return () => {
      active = false;
    };
  }, [id]);

  // Loading state
  if (result === null) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-4">
        <div className="w-full max-w-md mx-auto overflow-hidden rounded-2xl bg-[#FAF6F0] border border-[#E6DFD3] p-8 text-center space-y-4 shadow-xs">
          <Loader2 className="w-8 h-8 animate-spin text-[#B45309] mx-auto" />
          <p className="text-base font-semibold text-[#1C1917]">
            Loading your greeting...
          </p>
        </div>
      </div>
    );
  }

  // Missing or Expired state (NO fallback to localStorage or sample card)
  if (result.status !== 'ok') {
    const isError = result.status === 'error';
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-between px-4 py-8">
        <div className="my-auto w-full max-w-md mx-auto overflow-hidden rounded-2xl bg-[#FAF6F0] border border-[#E6DFD3] p-6 text-center space-y-5 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#F3ECE1] border border-[#D6CFC4] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6 text-[#B45309]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#1C1917]">
              {isError
                ? 'Unable to load greeting'
                : 'This free 15-day greeting has expired'}
            </h1>
            <p className="text-base text-[#57534E]">
              {isError
                ? result.message
                : 'Free WhatsApp greeting links stay active for 15 days. You can create a fresh one in seconds.'}
            </p>
          </div>
          <Link
            to="/"
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF7F2] font-semibold text-base flex items-center justify-center transition-colors"
          >
            Create Your Own Free Greeting
          </Link>
        </div>

        <footer className="w-full max-w-md mx-auto text-center pt-6">
          <a
            href="https://hornbillaistudio.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center min-h-[48px] px-3 text-sm font-medium text-[#57534E] hover:text-[#B45309] underline underline-offset-4"
          >
            Powered by Hornbill AI Studio
          </a>
        </footer>
      </div>
    );
  }

  const { greeting } = result;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917] flex flex-col">
      {showIntro && (
        <FlashCardIntro
          greeting={greeting}
          onReveal={() => setShowIntro(false)}
        />
      )}

      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-5 pb-8 space-y-5">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowIntro(true)}
            className="min-h-[48px] px-4 py-2 rounded-full bg-[#F3ECE1] hover:bg-[#EFE9DF] border border-[#D6CFC4] text-base font-semibold text-[#2C221E] inline-flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4 text-[#B45309]" />
            <span>Replay 3D Intro</span>
          </button>
        </div>

        <GreetingCardPreview
          mode={greeting.mode}
          themeId={greeting.themeId}
          recipientName={greeting.recipientName}
          title={greeting.title}
          message={greeting.message}
          senderName={greeting.senderName}
          imageDataUrl={greeting.imageDataUrl}
          showBadges={false}
        />

        {/* Viral Traffic Loop Footer */}
        <section className="w-full max-w-full overflow-hidden rounded-2xl bg-[#FAF6F0] border border-[#E6DFD3] p-5 text-center space-y-3">
          <p className="text-base font-semibold text-[#1C1917]">
            Send a warm greeting to someone special
          </p>
          <Link
            to="/"
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF7F2] font-semibold text-base flex items-center justify-center gap-2 transition-colors"
          >
            <Sparkles className="w-5 h-5" />
            <span>Create Your Own Free Greeting</span>
          </Link>
        </section>

        <footer className="text-center">
          <a
            href="https://hornbillaistudio.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center min-h-[48px] px-3 text-sm font-medium text-[#57534E] hover:text-[#B45309] underline underline-offset-4"
          >
            Powered by Hornbill AI Studio
          </a>
        </footer>
      </main>
    </div>
  );
}
