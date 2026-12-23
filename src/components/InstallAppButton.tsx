import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function isIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isWebKit = /WebKit/.test(ua);
  const isOtherIosBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
  return isIos && isWebKit && !isOtherIosBrowser;
}

export function InstallAppButton() {
  const [standalone, setStandalone] = useState<boolean>(() => isRunningStandalone());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [showFallbackNote, setShowFallbackNote] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = () => setStandalone(isRunningStandalone());
    mq.addEventListener?.('change', handleDisplayChange);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowFallbackNote(false);
    };

    const handleAppInstalled = () => {
      setStandalone(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
      setShowFallbackNote(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mq.removeEventListener?.('change', handleDisplayChange);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (standalone) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setStandalone(true);
      }
      setDeferredPrompt(null);
      return;
    }

    if (isIosSafari()) {
      setShowIosGuide((v) => !v);
      setShowFallbackNote(false);
      return;
    }

    setShowFallbackNote((v) => !v);
    setShowIosGuide(false);
  };

  return (
    <div className="w-full space-y-2">
      <button
        type="button"
        onClick={handleInstallClick}
        className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#FAF6F0] hover:bg-[#F3ECE1] border border-[#15803D]/40 text-[#15803D] text-base font-bold not-italic inline-flex items-center justify-center gap-2 transition-colors"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>

      {showIosGuide && (
        <div
          role="note"
          className="w-full rounded-xl bg-[#F3ECE1] border border-[#E8E2D9] p-3.5 text-left space-y-2 not-italic"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold text-[#1C1917] inline-flex items-center gap-1.5">
              <Share className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>Install on iPhone / iPad</span>
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              aria-label="Close install instructions"
              className="min-w-[32px] min-h-[32px] rounded-lg bg-[#FAF7F2] text-[#57534E] inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ol className="text-sm text-[#1C1917] space-y-1 leading-snug list-decimal list-inside">
            <li>Tap the Share button in Safari.</li>
            <li>Tap &ldquo;Add to Home Screen&rdquo;.</li>
          </ol>
        </div>
      )}

      {showFallbackNote && (
        <div
          role="note"
          className="w-full rounded-xl bg-[#F3ECE1] border border-[#E8E2D9] px-3.5 py-2.5 text-sm text-[#1C1917] not-italic leading-snug"
        >
          Open browser menu &rarr; Add to Home screen / Install app
        </div>
      )}
    </div>
  );
}
