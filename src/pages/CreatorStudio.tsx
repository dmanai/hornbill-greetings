import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Contact,
  Download,
  Loader2,
  MessageCircle,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { AppTopBar } from '../components/AppTopBar';
import { GreetingCardPreview } from '../components/GreetingCardPreview';
import { SkyBillboardSlot } from '../components/SkyBillboardSlot';
import { Toast, type ToastState } from '../components/Toast';
import { TrustNoteFooter } from '../components/TrustNoteFooter';
import { UnifiedPhotoUpload } from '../components/UnifiedPhotoUpload';
import { WhatsAppShareModal } from '../components/WhatsAppShareModal';
import { THEMES } from '../config/themes';
import { findUpcomingFestivalAlert } from '../data/nagalandCalendar2027';
import { buildWhatsAppShareUrl } from '../lib/whatsapp';
import { createGreeting, generateShortId, isFirebaseConfigured } from '../lib/firebase';
import type { CustomThemeStyle, GreetingDocument, StudioMode, ThemeId } from '../types/greeting';

type OccasionKey =
  | 'christmas'
  | 'goodmorning'
  | 'birthday'
  | 'wedding'
  | 'thankyou'
  | 'festival'
  | 'anniversary'
  | 'churchprayer'
  | 'rip'
  | 'congratulations';

const OCCASION_OPTIONS: Array<{
  id: OccasionKey;
  label: string;
  themeId: ThemeId;
  title: string;
  message: string;
  senderPrefix: string;
}> = [
  {
    id: 'christmas',
    label: 'Christmas',
    themeId: 'christmas',
    title: 'Merry Christmas',
    message: 'Wishing you peace, warmth, and joyful moments with loved ones this Christmas.',
    senderPrefix: 'Christmas Greeting from',
  },
  {
    id: 'goodmorning',
    label: 'Good Morning',
    themeId: 'newyear',
    title: 'Good Morning & Blessing',
    message: 'Good morning! May peace, strength, and grace brighten your day.',
    senderPrefix: 'Morning Blessing from',
  },
  {
    id: 'birthday',
    label: 'Birthday',
    themeId: 'birthday',
    title: 'Happy Birthday',
    message: 'Celebrating you today! Wishing you joy, good health, and blessings.',
    senderPrefix: 'Birthday Wishes from',
  },
  {
    id: 'wedding',
    label: 'Wedding',
    themeId: 'anniversary',
    title: 'Happy Wedding',
    message: 'Wishing you both a lifetime of love, unity, and God’s blessings.',
    senderPrefix: 'Wedding Wishes from',
  },
  {
    id: 'thankyou',
    label: 'Thank You',
    themeId: 'newyear',
    title: 'Thank You',
    message: 'Thank you so much for your kindness and support. Truly grateful.',
    senderPrefix: 'With Gratitude from',
  },
  {
    id: 'festival',
    label: 'Festival',
    themeId: 'festival',
    title: 'Warm Festival Wishes',
    message: 'Wishing you and your family joy, peace, and warm festive moments.',
    senderPrefix: 'Festival Greetings from',
  },
  {
    id: 'anniversary',
    label: 'Anniversary',
    themeId: 'anniversary',
    title: 'Happy Anniversary',
    message: 'Wishing you continued love, grace, and cherished years together.',
    senderPrefix: 'Anniversary Wishes from',
  },
  {
    id: 'churchprayer',
    label: 'Church Prayer',
    themeId: 'christmas',
    title: 'Praying for You',
    message: 'Holding you in prayer today. May the Lord grant peace and healing.',
    senderPrefix: 'Prayers from',
  },
  {
    id: 'rip',
    label: 'RIP',
    themeId: 'rip',
    title: 'In Loving Memory',
    message: 'With deepest sympathy and prayers. May cherished memories bring peace.',
    senderPrefix: 'A Memorial Tribute from',
  },
  {
    id: 'congratulations',
    label: 'Congratulations',
    themeId: 'custom',
    title: 'Congratulations!',
    message: 'Congratulations on your achievement! Wishing you continued success and blessings.',
    senderPrefix: 'Warm Wishes from',
  },
];

const THEME_GRID: Array<{
  id: string;
  label: string;
  themeId: ThemeId;
  swatch: string;
}> = [
  { id: 'christmas', label: 'Christmas', themeId: 'christmas', swatch: '#15803D' },
  { id: 'newyear', label: 'New Year', themeId: 'newyear', swatch: '#D97706' },
  { id: 'birthday', label: 'Birthday', themeId: 'birthday', swatch: '#C2410C' },
  { id: 'anniversary', label: 'Anniversary', themeId: 'anniversary', swatch: '#881337' },
  { id: 'festival', label: 'Festival', themeId: 'festival', swatch: '#B8860B' },
  { id: 'rip', label: 'RIP', themeId: 'rip', swatch: '#78716C' },
  { id: 'custom', label: 'Custom', themeId: 'custom', swatch: 'linear-gradient(135deg,#15803D,#D97706)' },
];

const CUSTOM_ACCENT_PRESETS = [
  { label: 'Forest Green', value: '#15803D' },
  { label: 'Warm Gold', value: '#B8860B' },
  { label: 'Deep Maroon', value: '#881337' },
  { label: 'Terracotta', value: '#C2410C' },
  { label: 'Royal Teal', value: '#0F766E' },
];

const CUSTOM_BG_TINTS = [
  { label: 'Ivory', value: '#FAF7F2' },
  { label: 'Soft Sage', value: '#F0F5F1' },
  { label: 'Warm Blush', value: '#FDF2F2' },
  { label: 'Golden Cream', value: '#FDF8EB' },
  { label: 'Slate', value: '#F1F5F9' },
];

const CUSTOM_BADGE_PRESETS = ['CONGRATULATIONS', 'GOD BLESS', 'SPECIAL DAY'];

const TONE_PRESETS: Array<{ label: string; text: string }> = [
  {
    label: 'Short',
    text: 'Wishing you peace, joy, and warm blessings today!',
  },
  {
    label: 'Warm',
    text: 'Sending heartfelt wishes for good health, happiness, and bright days ahead.',
  },
  {
    label: 'Naga English',
    text: 'Have a blessed day ahead! Take care and stay happy always.',
  },
  {
    label: 'Bible Verse',
    text: '“The Lord bless you and keep you; make His face shine on you.” — Num 6:24',
  },
];

const CONGRATS_TONE_PRESETS: Array<{ label: string; text: string }> = [
  {
    label: 'Short',
    text: 'Congratulations! So happy and proud of you!',
  },
  {
    label: 'Warm',
    text: 'Heartfelt congratulations on this wonderful milestone. Wishing you bright days ahead!',
  },
  {
    label: 'Naga English',
    text: 'Congratulations! So glad for your good news. May God bless you more and more.',
  },
  {
    label: 'Bible Verse',
    text: '“May He give you the desire of your heart and make all your plans succeed.” — Ps 20:4',
  },
];

type SendMode = 'single' | 'bulk';

interface SelectedContact {
  name?: string[];
  tel?: string[];
}

interface NavigatorWithContacts extends Navigator {
  contacts?: {
    select: (props: string[], options?: { multiple?: boolean }) => Promise<SelectedContact[]>;
  };
}

function normalizeTenDigitIndianNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

const STEPS = ['Occasion', 'Theme', 'Photo', 'Message', 'Preview', 'Share'];
const MAX_MSG_CHARS = 120;

export function CreatorStudio() {
  const [searchParams] = useSearchParams();
  const [occasion, setOccasion] = useState<OccasionKey>('christmas');
  const [themeKey, setThemeKey] = useState<string>('christmas');
  const [themeId, setThemeId] = useState<ThemeId>('christmas');
  const [mode, setMode] = useState<StudioMode>('quick');
  const [customTheme, setCustomTheme] = useState<CustomThemeStyle>({
    accentColor: '#15803D',
    bgTint: '#FAF7F2',
    badgeText: 'CONGRATULATIONS',
  });

  const [recipientName, setRecipientName] = useState('');
  const [title, setTitle] = useState(OCCASION_OPTIONS[0].title);
  const [message, setMessage] = useState(OCCASION_OPTIONS[0].message);
  const [senderName, setSenderName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [sendMode, setSendMode] = useState<SendMode>('single');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [modalPhone, setModalPhone] = useState('');

  const supportsContactPicker =
    typeof navigator !== 'undefined' &&
    typeof window !== 'undefined' &&
    'contacts' in navigator &&
    'ContactsManager' in window;

  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [compressedKb, setCompressedKb] = useState<number | null>(null);
  const [previewExpanded, setPreviewExpanded] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);

  const [submitting, setSubmitting] = useState(false);
  const [createdGreeting, setCreatedGreeting] = useState<GreetingDocument | null>(null);
  const [isLocalPreviewShare, setIsLocalPreviewShare] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const upcomingFestival = findUpcomingFestivalAlert();
  const activeOccasion =
    OCCASION_OPTIONS.find((o) => o.id === occasion) || OCCASION_OPTIONS[0];
  const baseTheme = THEMES[themeId] || THEMES.christmas;
  const activeTheme =
    themeId === 'custom'
      ? {
          ...baseTheme,
          label: customTheme.badgeText.trim() || activeOccasion.label,
          senderPrefix: activeOccasion.senderPrefix,
          primaryColor: customTheme.accentColor,
          secondaryColor: customTheme.accentColor,
          cardBg: customTheme.bgTint,
          cardBorder: customTheme.accentColor,
          badgeBg: `${customTheme.accentColor}1A`,
          badgeText: customTheme.accentColor,
        }
      : {
          ...baseTheme,
          label: activeOccasion.label,
          senderPrefix: activeOccasion.senderPrefix,
        };
  const activeTonePresets = occasion === 'congratulations' ? CONGRATS_TONE_PRESETS : TONE_PRESETS;

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ id: Date.now(), type, message: msg });
  };

  // Pre-fill from Calendar tab or Unified Search
  useEffect(() => {
    const qType = searchParams.get('type') as OccasionKey | null;
    const qTitle = searchParams.get('title');
    const qDate = searchParams.get('date');

    if (qType === 'festival' && qTitle) {
      setOccasion('festival');
      setThemeKey('festival');
      setThemeId('festival');
      setTitle(qTitle);
      setMessage(
        qDate
          ? `Warm wishes and blessings on ${qTitle} (${qDate})!`.slice(0, MAX_MSG_CHARS)
          : `Warm wishes and blessings on ${qTitle}!`.slice(0, MAX_MSG_CHARS)
      );
      setCurrentStep(4);
      return;
    }

    if (qType) {
      const match = OCCASION_OPTIONS.find((o) => o.id === qType);
      if (match) {
        setOccasion(match.id);
        setThemeId(match.themeId);
        setThemeKey(match.themeId);
        setTitle(match.title);
        setMessage(match.message.slice(0, MAX_MSG_CHARS));
        setCurrentStep(2);
      }
    }
  }, [searchParams]);

  const handleOccasionSelect = (opt: (typeof OCCASION_OPTIONS)[number]) => {
    setOccasion(opt.id);
    setThemeId(opt.themeId);
    setThemeKey(opt.id === 'festival' ? 'festival' : opt.themeId);
    if (opt.id === 'congratulations') {
      setCustomTheme((prev) => ({ ...prev, badgeText: 'CONGRATULATIONS' }));
    }
    setTitle(opt.title);
    setMessage(opt.message.slice(0, MAX_MSG_CHARS));
    setCurrentStep(2);
  };

  const handleThemeSelect = (item: (typeof THEME_GRID)[number]) => {
    setThemeKey(item.id);
    setThemeId(item.themeId);
    const theme = THEMES[item.themeId];
    if (item.id !== 'custom') {
      setTitle(item.id === 'festival' ? 'Warm Festival Wishes' : theme.defaultTitle);
      setMessage(theme.defaultMessage.slice(0, MAX_MSG_CHARS));
    }
    setCurrentStep(3);
  };

  const handleAutoFillFestival = () => {
    if (!upcomingFestival) return;
    setOccasion('festival');
    setThemeKey('festival');
    setThemeId('festival');
    setTitle(upcomingFestival.title);
    setMessage(
      `Warm wishes and blessings this ${upcomingFestival.title}!`.slice(0, MAX_MSG_CHARS)
    );
    setCurrentStep(4);
    showToast('success', `Auto-filled greeting for ${upcomingFestival.title}.`);
  };

  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    const w = 1080;
    const h = 1520;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = activeTheme.cardBg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = activeTheme.cardBorder;
    ctx.lineWidth = 22;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.strokeStyle = `${activeTheme.secondaryColor}88`;
    ctx.lineWidth = 6;
    ctx.strokeRect(64, 64, w - 128, h - 128);

    const greetingLine =
      sendMode === 'bulk'
        ? 'Hi!'
        : activeTheme.isMemorial
          ? `IN LOVING MEMORY OF ${(recipientName.trim() || 'Beloved Soul').toUpperCase()}`
          : `FOR ${(recipientName.trim() || 'Dear Friend').toUpperCase()}`;

    ctx.textAlign = 'center';
    ctx.fillStyle = activeTheme.primaryColor;
    ctx.font = '700 32px sans-serif';
    ctx.fillText(greetingLine, w / 2, 360);

    ctx.fillStyle = '#1C1917';
    ctx.font = '800 76px Georgia, serif';
    ctx.fillText(title.trim() || activeTheme.defaultTitle, w / 2, 520);

    // Wrap message
    const msg = (message.trim() || activeTheme.defaultMessage).slice(0, 140);
    ctx.fillStyle = '#2C221E';
    ctx.font = '500 44px sans-serif';
    const words = msg.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(test).width > w - 240 && cur) {
        lines.push(cur);
        cur = word;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    let y = 720;
    for (const line of lines) {
      ctx.fillText(line, w / 2, y);
      y += 68;
    }

    ctx.fillStyle = '#786B63';
    ctx.font = '600 30px sans-serif';
    ctx.fillText(activeTheme.senderPrefix, w / 2, 1180);
    ctx.fillStyle = '#1C1917';
    ctx.font = '800 46px sans-serif';
    ctx.fillText(senderName.trim() || 'Our Family', w / 2, 1245);

    ctx.fillStyle = '#78716C';
    ctx.font = '500 24px sans-serif';
    ctx.fillText('Free on Hornbill AI Studio • sky.hornbillaistudio.in', w / 2, 1400);

    const link = document.createElement('a');
    link.download = `${(title.trim() || 'greeting').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('success', 'Card downloaded as PNG.');
  };

  const handlePickContact = async () => {
    try {
      const nav = navigator as NavigatorWithContacts;
      if (!nav.contacts?.select) return;
      const results = await nav.contacts.select(['name', 'tel'], { multiple: false });
      const chosen = results?.[0];
      if (!chosen) return;
      const rawTel = chosen.tel?.[0] || '';
      const cleaned = normalizeTenDigitIndianNumber(rawTel);
      if (cleaned) {
        setRecipientPhone(cleaned);
        setPhoneError(null);
      }
      const contactName = chosen.name?.[0]?.trim();
      if (contactName && !recipientName.trim()) {
        setRecipientName(contactName.slice(0, 80));
      }
    } catch {
      // User cancelled or browser rejected — fail silently
    }
  };

  const createAndOpenShare = async (directPhoneDigits: string) => {
    setCurrentStep(6);

    const finalRecipient =
      sendMode === 'bulk'
        ? 'Hi!'
        : recipientName.trim() || (activeTheme.isMemorial ? 'Beloved Soul' : 'Dear Friend');
    const finalTitle = title.trim() || activeTheme.defaultTitle;
    const finalMessage = message.trim() || activeTheme.defaultMessage;
    const finalSender = senderName.trim() || 'Our Family';

    const openWhatsApp = (greetingDoc: GreetingDocument) => {
      const shareUrl = `${window.location.origin}/g/${greetingDoc.id}?t=${greetingDoc.themeId}`;
      const text =
        sendMode === 'bulk'
          ? `Hi! ${finalTitle}\n${shareUrl}`
          : `${finalTitle}\n${shareUrl}`;
      const href = buildWhatsAppShareUrl(directPhoneDigits, text);
      window.open(href, '_blank', 'noopener,noreferrer');
    };

    if (!isFirebaseConfigured) {
      const nowMs = Date.now();
      const previewDoc: GreetingDocument = {
        id: generateShortId(8),
        mode,
        themeId,
        recipientName: finalRecipient,
        title: finalTitle,
        message: finalMessage,
        senderName: finalSender,
        imageDataUrl,
        customTheme: themeId === 'custom' ? customTheme : undefined,
        createdAtMs: nowMs,
        expiresAtMs: nowMs + 72 * 60 * 60 * 1000,
      };
      setIsLocalPreviewShare(true);
      setModalPhone(directPhoneDigits);
      setCreatedGreeting(previewDoc);
      openWhatsApp(previewDoc);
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
        customTheme: themeId === 'custom' ? customTheme : undefined,
      });
      setIsLocalPreviewShare(false);
      setModalPhone(directPhoneDigits);
      setCreatedGreeting(doc);
      openWhatsApp(doc);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save your greeting.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sendMode === 'bulk') {
      setPhoneError(null);
      await createAndOpenShare('');
      return;
    }

    const tenDigits = normalizeTenDigitIndianNumber(recipientPhone);
    if (!/^[0-9]{10}$/.test(tenDigits)) {
      setPhoneError(
        "Enter a 10-digit WhatsApp number, choose from Phone Contacts, or tap 'Pick chat in WhatsApp' below."
      );
      return;
    }
    setPhoneError(null);
    await createAndOpenShare(tenDigits);
  };

  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1C1917] overflow-x-hidden">
      <AppTopBar />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <main className="w-full max-w-md mx-auto px-4 pt-3 pb-8 space-y-4">
        {/* Compact Step Progress Bar (1..6) */}
        <section aria-label="Creation Progress" className="space-y-1.5">
          <div className="grid grid-cols-6 gap-1">
            {STEPS.map((label, idx) => {
              const num = idx + 1;
              const active = num <= currentStep;
              return (
                <div key={label} className="space-y-1">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      active ? 'bg-[#15803D]' : 'bg-[#E8E2D9]'
                    }`}
                  />
                  <p
                    className={`text-[10px] text-center truncate ${
                      num === currentStep ? 'font-bold text-[#15803D]' : 'text-[#78716C]'
                    }`}
                  >
                    {num} {label}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Smart Festival Alert Banner (Linked to 2027 Nagaland Calendar) */}
        {upcomingFestival && (
          <section className="rounded-2xl bg-[#FEF3C7]/75 border border-[#D4AF37]/60 p-3.5 flex flex-col gap-2.5">
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-[#B8860B] shrink-0 mt-0.5" />
              <p className="text-sm font-semibold text-[#1C1917] leading-snug">
                {upcomingFestival.greetPrompt ||
                  `${upcomingFestival.displayDate}: ${upcomingFestival.title}`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoFillFestival}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold transition-colors"
            >
              Auto-Fill Greeting
            </button>
          </section>
        )}

        {/* Sticky / Collapsible Live Preview */}
        <section
          aria-label="Live Greeting Card Preview"
          className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-3.5 space-y-2.5"
        >
          <button
            type="button"
            onClick={() => setPreviewExpanded((v) => !v)}
            className="w-full flex items-center justify-between text-sm font-bold text-[#1C1917]"
          >
            <span>Live Preview</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
              {previewExpanded ? 'Hide' : 'Show'}
              {previewExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </button>

          {previewExpanded && (
            <GreetingCardPreview
              mode={mode}
              themeId={themeId}
              recipientName={sendMode === 'bulk' ? 'Hi!' : recipientName}
              title={title}
              message={message}
              senderName={senderName}
              imageDataUrl={imageDataUrl}
              customTheme={themeId === 'custom' ? customTheme : undefined}
              badgeLabelOverride={
                themeId === 'custom'
                  ? customTheme.badgeText.trim() || activeOccasion.label
                  : activeOccasion.label
              }
              senderPrefixOverride={activeOccasion.senderPrefix}
              showBadges={false}
            />
          )}
        </section>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* 1. Occasion Box Grid (2 cols mobile, 3 cols desktop) */}
          <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#1C1917]">1. Choose Occasion</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {OCCASION_OPTIONS.map((opt) => {
                const active = occasion === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleOccasionSelect(opt)}
                    className={`min-h-[48px] px-2.5 rounded-xl border text-sm font-semibold text-center leading-tight transition-colors ${
                      active
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-[#F3ECE1] text-[#1C1917] border-[#E8E2D9] hover:bg-[#EFE9DF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Theme 3-Box-Per-Row Grid */}
          <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#1C1917]">2. Choose Theme</h2>
            <div className="grid grid-cols-3 gap-2.5">
              {THEME_GRID.map((item) => {
                const active = themeKey === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleThemeSelect(item)}
                    className={`min-h-[56px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-colors ${
                      active
                        ? 'border-[#15803D] bg-[#ECFDF5] ring-1 ring-[#15803D]'
                        : 'border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#F3ECE1]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-white shadow-xs"
                      style={{ background: item.swatch }}
                    />
                    <span className="text-xs font-semibold text-[#1C1917]">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Inline Custom Theme Customizer */}
            {themeId === 'custom' && (
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] p-3.5 space-y-3.5">
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-[#1C1917]">
                    Accent &amp; Border Color
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {CUSTOM_ACCENT_PRESETS.map((c) => {
                      const active = customTheme.accentColor.toLowerCase() === c.value.toLowerCase();
                      return (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() =>
                            setCustomTheme((prev) => ({ ...prev, accentColor: c.value }))
                          }
                          title={c.label}
                          aria-label={c.label}
                          className={`w-9 h-9 rounded-full border-2 transition-transform ${
                            active ? 'border-[#1C1917] scale-110' : 'border-white shadow-xs'
                          }`}
                          style={{ backgroundColor: c.value }}
                        />
                      );
                    })}
                    <label className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-full bg-[#FFFFFF] border border-[#E8E2D9] text-xs font-semibold text-[#1C1917] cursor-pointer">
                      <input
                        type="color"
                        value={customTheme.accentColor}
                        onChange={(e) =>
                          setCustomTheme((prev) => ({ ...prev, accentColor: e.target.value }))
                        }
                        className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer"
                      />
                      <span>Pick</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-[#1C1917]">Background Tint</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CUSTOM_BG_TINTS.map((tint) => {
                      const active = customTheme.bgTint.toLowerCase() === tint.value.toLowerCase();
                      return (
                        <button
                          key={tint.label}
                          type="button"
                          onClick={() =>
                            setCustomTheme((prev) => ({ ...prev, bgTint: tint.value }))
                          }
                          className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                            active
                              ? 'border-[#15803D] bg-[#ECFDF5] text-[#15803D]'
                              : 'border-[#E8E2D9] bg-[#FFFFFF] text-[#1C1917]'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-[#D6D3D1]"
                            style={{ backgroundColor: tint.value }}
                          />
                          <span>{tint.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="customBadgeText"
                    className="block text-xs font-bold text-[#1C1917]"
                  >
                    Header Badge Text
                  </label>
                  <input
                    id="customBadgeText"
                    type="text"
                    maxLength={40}
                    value={customTheme.badgeText}
                    onChange={(e) =>
                      setCustomTheme((prev) => ({ ...prev, badgeText: e.target.value }))
                    }
                    placeholder="e.g. CONGRATULATIONS"
                    className="w-full min-h-[48px] px-3 rounded-xl bg-[#FFFFFF] border border-[#E8E2D9] text-base text-[#1C1917] focus:outline-none focus:border-[#15803D]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {CUSTOM_BADGE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setCustomTheme((prev) => ({ ...prev, badgeText: preset }))
                        }
                        className="min-h-[34px] px-2.5 rounded-full bg-[#EFE9DF] border border-[#E8E2D9] text-[11px] font-bold text-[#1C1917]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMode('quick')}
                className={`min-h-[48px] rounded-xl border text-xs font-semibold ${
                  mode === 'quick'
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-[#EFE9DF] text-[#1C1917] border-[#E8E2D9]'
                }`}
              >
                Quick Card Maker
              </button>
              <button
                type="button"
                onClick={() => setMode('card916')}
                className={`min-h-[48px] rounded-xl border text-xs font-semibold ${
                  mode === 'card916'
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-[#EFE9DF] text-[#1C1917] border-[#E8E2D9]'
                }`}
              >
                Upload 9:16 Card
              </button>
            </div>
          </section>

          {/* 3. Unified Photo Upload (Max 150 KB) */}
          <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4">
            <UnifiedPhotoUpload
              label="3. Add Photo (Optional)"
              value={imageDataUrl}
              sizeKb={compressedKb}
              onChange={(url, kb) => {
                setImageDataUrl(url);
                setCompressedKb(kb);
                setCurrentStep(4);
              }}
              onError={(msg) => showToast('error', msg)}
            />
          </section>

          {/* 4. Form Fields (2-Mode Toggle: 1 Person vs Bulk / Groups) */}
          <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 space-y-4">
            <h2 className="text-sm font-bold text-[#1C1917]">4. Names &amp; Personal Message</h2>

            {/* 2-Button Send Mode Pill Switcher */}
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Sending Mode">
              <button
                type="button"
                role="tab"
                aria-selected={sendMode === 'single'}
                onClick={() => {
                  setSendMode('single');
                  setPhoneError(null);
                }}
                className={`min-h-[48px] px-3 rounded-xl border text-sm font-bold not-italic inline-flex items-center justify-center gap-1.5 transition-colors ${
                  sendMode === 'single'
                    ? 'bg-[#15803D] text-white border-[#15803D] shadow-sm'
                    : 'bg-[#F3ECE1] text-[#1C1917] border-[#E8E2D9] hover:bg-[#EFE9DF]'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span>1 Person</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sendMode === 'bulk'}
                onClick={() => {
                  setSendMode('bulk');
                  setPhoneError(null);
                }}
                className={`min-h-[48px] px-3 rounded-xl border text-sm font-bold not-italic inline-flex items-center justify-center gap-1.5 transition-colors ${
                  sendMode === 'bulk'
                    ? 'bg-[#15803D] text-white border-[#15803D] shadow-sm'
                    : 'bg-[#F3ECE1] text-[#1C1917] border-[#E8E2D9] hover:bg-[#EFE9DF]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Bulk / Groups</span>
              </button>
            </div>

            {sendMode === 'bulk' ? (
              <div className="rounded-xl bg-[#ECFDF5] border border-[#86EFAC] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#14532D] leading-snug">
                Great for sending to multiple friends, family &amp; church groups at once — card greets with &lsquo;Hi!&rsquo;.
              </div>
            ) : (
              /* Field 1: Recipient Name (1 Person mode only) */
              <div className="space-y-1.5">
                <label htmlFor="recipientName" className="block text-sm font-semibold text-[#1C1917]">
                  Recipient Name
                </label>
                <input
                  id="recipientName"
                  type="text"
                  maxLength={80}
                  value={recipientName}
                  onFocus={() => setCurrentStep(4)}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Mom, Uncle, Dear Friend"
                  className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
                />
              </div>
            )}

            {/* Field 2: Personal Message / Caption + Counter + 4 Tone Buttons */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="personalMessage" className="text-sm font-semibold text-[#1C1917]">
                  Personal Message / Caption
                </label>
                <span className="text-xs font-semibold text-[#78716C]">
                  {message.length} / {MAX_MSG_CHARS}
                </span>
              </div>
              <textarea
                id="personalMessage"
                rows={3}
                maxLength={MAX_MSG_CHARS}
                value={message}
                onFocus={() => setCurrentStep(4)}
                onChange={(e) => setMessage(e.target.value.slice(0, MAX_MSG_CHARS))}
                placeholder="Write a warm note..."
                className="w-full p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {activeTonePresets.map((tone) => (
                  <button
                    key={tone.label}
                    type="button"
                    onClick={() => setMessage(tone.text.slice(0, MAX_MSG_CHARS))}
                    className="min-h-[40px] px-2 rounded-xl bg-[#EFE9DF] hover:bg-[#E5DDD0] border border-[#E8E2D9] text-xs font-semibold text-[#1C1917]"
                  >
                    {tone.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Field 3: Sender Name */}
            <div className="space-y-1.5">
              <label htmlFor="senderName" className="block text-sm font-semibold text-[#1C1917]">
                Sender Name
              </label>
              <input
                id="senderName"
                type="text"
                maxLength={80}
                value={senderName}
                onFocus={() => setCurrentStep(4)}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="e.g. Our Family"
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D]"
              />
            </div>

            {/* Field 4: Recipient WhatsApp Number (1 Person mode only) */}
            {sendMode === 'single' && (
              <div className="space-y-2">
                <label htmlFor="recipientPhone" className="block text-sm font-semibold text-[#1C1917]">
                  Recipient WhatsApp Number
                </label>
                <input
                  id="recipientPhone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  value={recipientPhone}
                  onChange={(e) => {
                    setRecipientPhone(e.target.value);
                    if (phoneError) setPhoneError(null);
                  }}
                  placeholder="Enter 10-digit WhatsApp number"
                  className={`w-full min-h-[48px] px-3.5 rounded-xl bg-[#FAF7F2] border text-base text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#15803D] ${
                    phoneError ? 'border-[#DC2626]' : 'border-[#E8E2D9]'
                  }`}
                />
                {supportsContactPicker && (
                  <button
                    type="button"
                    onClick={handlePickContact}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#EFE9DF] hover:bg-[#E5DDD0] border border-[#D6CFC4] text-sm font-semibold text-[#1C1917] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Contact className="w-4 h-4 text-[#15803D]" />
                    <span>Choose from Phone Contacts</span>
                  </button>
                )}
                {phoneError && (
                  <p className="text-xs font-medium text-[#B91C1C] leading-snug">{phoneError}</p>
                )}
                <p className="text-xs text-[#78716C]">
                  Only for your own share tap — never saved or posted publicly.
                </p>
              </div>
            )}
          </section>

          {/* 6. Download Card & Share on WhatsApp */}
          <section className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadCard}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#EFE9DF] hover:bg-[#E5DDD0] border border-[#E8E2D9] text-[#1C1917] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Card</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Link...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {sendMode === 'bulk'
                        ? 'Share to Multiple on WhatsApp'
                        : 'Share on WhatsApp'}
                    </span>
                  </>
                )}
              </button>
            </div>

            {sendMode === 'single' && (
              <div className="text-center">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setPhoneError(null);
                    createAndOpenShare('');
                  }}
                  className="text-xs sm:text-sm font-semibold text-[#15803D] hover:text-[#166534] underline underline-offset-4 disabled:opacity-50"
                >
                  Don&apos;t know the number? Pick their chat in WhatsApp
                </button>
              </div>
            )}
          </section>
        </form>

        <SkyBillboardSlot />
        <TrustNoteFooter />
      </main>

      {createdGreeting && (
        <WhatsAppShareModal
          greeting={createdGreeting}
          initialPhone={sendMode === 'bulk' ? '' : modalPhone}
          isLocalPreview={isLocalPreviewShare}
          sendMode={sendMode}
          onPhoneChange={setRecipientPhone}
          onClose={() => setCreatedGreeting(null)}
          onCopied={() => showToast('success', 'Greeting link copied to clipboard.')}
        />
      )}
    </div>
  );
}
