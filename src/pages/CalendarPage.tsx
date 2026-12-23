import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  ExternalLink,
  MapPin,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AppTopBar } from '../components/AppTopBar';
import { SkyBillboardSlot } from '../components/SkyBillboardSlot';
import { Toast, type ToastState } from '../components/Toast';
import { TrustNoteFooter } from '../components/TrustNoteFooter';
import {
  CALENDAR_MONTHS,
  FULL_MONTH_NAMES,
  NAGALAND_CALENDAR_2027,
  type NagalandCalendarEvent,
} from '../data/nagalandCalendar2027';

type PlanCategory =
  | 'Wedding'
  | 'Things to Do'
  | 'Meeting'
  | 'Picnic'
  | 'Exam'
  | 'Church Event'
  | 'Other';

const PLAN_CATEGORIES: PlanCategory[] = [
  'Wedding',
  'Things to Do',
  'Meeting',
  'Picnic',
  'Exam',
  'Church Event',
  'Other',
];

interface PersonalPlan {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: PlanCategory;
  note: string;
  createdAt: number;
}

const PLANS_STORAGE_KEY = 'hornbill_calendar_plans_v1';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

type PeriodOption = {
  id: string;
  label: string;
  year: number; // 0 for All
  month: number; // 0 for All, 1..12
};

const PERIOD_OPTIONS: PeriodOption[] = [
  { id: '2026-12', label: 'Dec 26', year: 2026, month: 12 },
  { id: 'all', label: 'All', year: 0, month: 0 },
  ...Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    return {
      id: `2027-${String(m).padStart(2, '0')}`,
      label: CALENDAR_MONTHS[m],
      year: 2027,
      month: m,
    };
  }),
];

function loadPlans(): PersonalPlan[] {
  try {
    const raw = localStorage.getItem(PLANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePlans(plans: PersonalPlan[]): void {
  try {
    localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans));
  } catch {
    // Ignore storage quota errors
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDateDisplay(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const [y, m, d] = parts;
  const shortMonth = CALENDAR_MONTHS[m] || '';
  return `${d} ${shortMonth} ${y}`;
}

function buildGoogleCalendarUrl(opts: {
  title: string;
  date: string; // YYYY-MM-DD
  endDate?: string; // inclusive YYYY-MM-DD
  details: string;
  location?: string;
}): string {
  const startCompact = opts.date.replace(/-/g, '');
  let endCompact = '';
  const baseEnd = opts.endDate || opts.date;
  const [y, m, d] = baseEnd.split('-').map(Number);
  if (y && m && d) {
    const nextDay = new Date(Date.UTC(y, m - 1, d + 1));
    endCompact = `${nextDay.getUTCFullYear()}${pad2(nextDay.getUTCMonth() + 1)}${pad2(
      nextDay.getUTCDate()
    )}`;
  } else {
    endCompact = startCompact;
  }

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: opts.title,
    dates: `${startCompact}/${endCompact}`,
    details: `${opts.details}\n\nAdded via Hornbill AI Studio • https://sky.hornbillaistudio.in`,
  });
  if (opts.location) {
    params.set('location', opts.location);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function getFestivalDotColor(category: NagalandCalendarEvent['category']): string {
  if (category === 'Tribal Festival') return 'bg-[#15803D]';
  if (category === 'Church') return 'bg-[#B8860B]';
  if (category === 'State Holiday') return 'bg-[#B45309]';
  return 'bg-[#78716C]';
}

export function CalendarPage() {
  const navigate = useNavigate();
  const todayIso = useMemo(
    () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()),
    []
  );
  const [todayYear, todayMonth] = useMemo(() => {
    const parts = todayIso.split('-').map(Number);
    return [parts[0] || 2026, parts[1] || 12];
  }, [todayIso]);

  const initialPeriod = useMemo(() => {
    const match = PERIOD_OPTIONS.find((p) => p.year === todayYear && p.month === todayMonth);
    return match ? match.id : '2026-12';
  }, [todayYear, todayMonth]);

  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(initialPeriod);
  const [selectedDate, setSelectedDate] = useState<string | null>(todayIso);
  const [activeEvent, setActiveEvent] = useState<NagalandCalendarEvent | null>(null);

  const [plans, setPlans] = useState<PersonalPlan[]>(() => loadPlans());
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planTitle, setPlanTitle] = useState('');
  const [planDate, setPlanDate] = useState(todayIso);
  const [planCategory, setPlanCategory] = useState<PlanCategory>('Things to Do');
  const [planNote, setPlanNote] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const selectedPeriod = useMemo(
    () => PERIOD_OPTIONS.find((p) => p.id === selectedPeriodId) || PERIOD_OPTIONS[0],
    [selectedPeriodId]
  );

  useEffect(() => {
    savePlans(plans);
  }, [plans]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  };

  const handleJumpToday = () => {
    const match = PERIOD_OPTIONS.find((p) => p.year === todayYear && p.month === todayMonth);
    setSelectedPeriodId(match ? match.id : '2026-12');
    setSelectedDate(todayIso);
    setActiveEvent(null);
  };

  const openAddPlan = (defaultDate?: string) => {
    const fallbackDate =
      defaultDate ||
      selectedDate ||
      (selectedPeriod.year > 0
        ? `${selectedPeriod.year}-${pad2(selectedPeriod.month)}-01`
        : todayIso);
    setPlanDate(fallbackDate);
    setPlanTitle('');
    setPlanCategory('Things to Do');
    setPlanNote('');
    setShowPlanForm(true);
  };

  const handleToggleAddPlan = () => {
    if (showPlanForm) {
      setShowPlanForm(false);
    } else {
      openAddPlan();
    }
  };

  const handleSavePlan = (e: FormEvent) => {
    e.preventDefault();
    if (planTitle.trim().length < 2) {
      showToast('error', 'Please enter a title for your plan.');
      return;
    }
    if (!planDate) {
      showToast('error', 'Please pick a date.');
      return;
    }
    const created: PersonalPlan = {
      id: `plan-${Date.now()}`,
      title: planTitle.trim().slice(0, 80),
      date: planDate,
      category: planCategory,
      note: planNote.trim().slice(0, 200),
      createdAt: Date.now(),
    };
    setPlans((prev) => [created, ...prev].sort((a, b) => a.date.localeCompare(b.date)));
    const [yStr, mStr] = planDate.split('-');
    const periodMatch = PERIOD_OPTIONS.find(
      (p) => p.year === Number(yStr) && p.month === Number(mStr)
    );
    if (periodMatch) {
      setSelectedPeriodId(periodMatch.id);
      setSelectedDate(planDate);
    }
    setShowPlanForm(false);
    showToast('success', 'Plan saved to your personal calendar.');
  };

  const handleDeletePlan = (id: string) => {
    setPlans((prev) => prev.filter((p) => p.id !== id));
    showToast('success', 'Plan removed.');
  };

  const handleMakeGreet = (title: string, displayDate: string) => {
    const params = new URLSearchParams({
      type: 'festival',
      title,
      date: displayDate,
    });
    navigate(`/?${params.toString()}`);
  };

  const handleShareDate = (opts: {
    title: string;
    displayDate: string;
    subtitle?: string;
    note?: string;
  }) => {
    const lines = [`📅 ${opts.displayDate} — ${opts.title}`];
    if (opts.subtitle) lines.push(`📍 ${opts.subtitle}`);
    if (opts.note) lines.push(opts.note);
    lines.push('', 'View on Hornbill AI Studio • https://sky.hornbillaistudio.in');
    window.open(
      `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  // Calendar grid computation for selectedPeriod when a specific year+month is selected
  const monthGrid = useMemo(() => {
    if (selectedPeriod.year === 0 || selectedPeriod.month === 0) return [];
    const firstWeekday = new Date(selectedPeriod.year, selectedPeriod.month - 1, 1).getDay();
    const daysInMonth = new Date(selectedPeriod.year, selectedPeriod.month, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [selectedPeriod]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, NagalandCalendarEvent[]>();
    for (const ev of NAGALAND_CALENDAR_2027) {
      const existing = map.get(ev.date) || [];
      existing.push(ev);
      map.set(ev.date, existing);
    }
    return map;
  }, []);

  const plansByDay = useMemo(() => {
    const map = new Map<string, PersonalPlan[]>();
    for (const p of plans) {
      const existing = map.get(p.date) || [];
      existing.push(p);
      map.set(p.date, existing);
    }
    return map;
  }, [plans]);

  const filteredEvents = useMemo(() => {
    let list = NAGALAND_CALENDAR_2027;
    if (selectedPeriod.year > 0 && selectedPeriod.month > 0) {
      list = list.filter((ev) => {
        const evYear = ev.year ?? 2027;
        return evYear === selectedPeriod.year && ev.month === selectedPeriod.month;
      });
    }
    if (selectedDate) {
      const exact = list.filter((ev) => {
        if (ev.date === selectedDate) return true;
        if (ev.endDate && selectedDate >= ev.date && selectedDate <= ev.endDate) return true;
        return false;
      });
      return exact;
    }
    return list;
  }, [selectedPeriod, selectedDate]);

  const filteredPlans = useMemo(() => {
    let list = plans;
    if (selectedPeriod.year > 0 && selectedPeriod.month > 0) {
      const prefix = `${selectedPeriod.year}-${pad2(selectedPeriod.month)}-`;
      list = list.filter((p) => p.date.startsWith(prefix));
    }
    if (selectedDate) {
      list = list.filter((p) => p.date === selectedDate);
    }
    return [...list].sort((a, b) => a.date.localeCompare(b.date));
  }, [plans, selectedPeriod, selectedDate]);

  const renderEventActions = (opts: {
    title: string;
    date: string;
    endDate?: string;
    displayDate: string;
    subtitle?: string;
    note?: string;
  }) => (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
      <button
        type="button"
        onClick={() => handleMakeGreet(opts.title, opts.displayDate)}
        className="w-full min-h-[48px] px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
      >
        <Sparkles className="w-4 h-4 shrink-0" />
        <span>Make Greet</span>
      </button>
      <a
        href={buildGoogleCalendarUrl({
          title: opts.title,
          date: opts.date,
          endDate: opts.endDate,
          details: opts.note || opts.title,
          location: opts.subtitle,
        })}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full min-h-[48px] px-3 rounded-xl bg-[#EFE9DF] hover:bg-[#E5DCCD] border border-[#E8E2D9] text-[#1C1917] text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
      >
        <CalendarPlus className="w-4 h-4 shrink-0 text-[#15803D]" />
        <span className="truncate">Google Cal</span>
        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#78716C]" />
      </a>
      <button
        type="button"
        onClick={() => handleShareDate(opts)}
        className="w-full min-h-[48px] px-3 rounded-xl bg-[#EFE9DF] hover:bg-[#E5DCCD] border border-[#E8E2D9] text-[#1C1917] text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
      >
        <MessageCircle className="w-4 h-4 shrink-0 text-[#15803D]" />
        <span>Share Date</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1C1917] overflow-x-hidden">
      <AppTopBar />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <main className="w-full max-w-md mx-auto px-4 pt-4 pb-8 space-y-4">
        {activeEvent ? (
          <>
            <button
              type="button"
              onClick={() => setActiveEvent(null)}
              className="min-h-[48px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#57534E] hover:text-[#1C1917]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Calendar</span>
            </button>

            <article className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-5 shadow-xs space-y-4">
              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-1 rounded-full bg-[#F3ECE1] text-xs font-bold text-[#9A6E08]">
                  {activeEvent.category}
                </span>
                <h1 className="font-display text-2xl font-bold text-[#1C1917] leading-tight">
                  {activeEvent.title}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#57534E] pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#15803D]" />
                    {activeEvent.displayDate}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#15803D]" />
                    {activeEvent.district}
                  </span>
                </div>
              </div>

              <p className="text-sm text-[#1C1917] leading-relaxed border-t border-[#E8E2D9] pt-3">
                {activeEvent.note}
              </p>

              {renderEventActions({
                title: activeEvent.title,
                date: activeEvent.date,
                endDate: activeEvent.endDate,
                displayDate: activeEvent.displayDate,
                subtitle: activeEvent.district,
                note: activeEvent.note,
              })}

              <button
                type="button"
                onClick={() => {
                  setActiveEvent(null);
                  openAddPlan(activeEvent.date);
                }}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FAF7F2] hover:bg-[#F3ECE1] border border-[#E8E2D9] text-[#1C1917] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4 text-[#15803D]" />
                <span>Add Personal Plan on this Date</span>
              </button>
            </article>

            <SkyBillboardSlot />
          </>
        ) : (
          <>
            {/* Header */}
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-[#1C1917] leading-tight">
                Nagaland Calendar (Dec 2026 – 2027)
              </h1>
              <p className="text-xs text-[#57534E]">
                Holidays, tribal festivals, church dates &amp; personal planner.
              </p>
            </div>

            {/* Hide/Show Inline Add Plan Toggle */}
            <button
              type="button"
              onClick={handleToggleAddPlan}
              className={`w-full min-h-[48px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                showPlanForm
                  ? 'bg-[#EFE9DF] hover:bg-[#E5DCCD] border border-[#E8E2D9] text-[#1C1917]'
                  : 'bg-[#15803D] hover:bg-[#166534] text-white'
              }`}
            >
              {showPlanForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{showPlanForm ? 'Hide Plan Form' : '+ Add Plan'}</span>
            </button>

            {/* Collapsible Inline Personal Planner Form */}
            {showPlanForm && (
              <form
                onSubmit={handleSavePlan}
                className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 shadow-xs space-y-3"
              >
                <h2 className="text-sm font-bold text-[#1C1917]">Add Personal Plan</h2>
                <div>
                  <label className="block text-xs font-semibold text-[#57534E] mb-1">
                    Event / Plan Title
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={planTitle}
                    onChange={(e) => setPlanTitle(e.target.value)}
                    placeholder="e.g. Cousin's Wedding, Church Youth Picnic..."
                    className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] focus:outline-none focus:border-[#15803D]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#57534E] mb-1">Date</label>
                    <input
                      type="date"
                      value={planDate}
                      onChange={(e) => setPlanDate(e.target.value)}
                      className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#57534E] mb-1">
                      Category
                    </label>
                    <select
                      value={planCategory}
                      onChange={(e) => setPlanCategory(e.target.value as PlanCategory)}
                      className="w-full min-h-[48px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] focus:outline-none focus:border-[#15803D]"
                    >
                      {PLAN_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#57534E] mb-1">
                    Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={200}
                    value={planNote}
                    onChange={(e) => setPlanNote(e.target.value)}
                    placeholder="Venue, time, or short reminder..."
                    className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-base text-[#1C1917] focus:outline-none focus:border-[#15803D]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold transition-colors"
                >
                  Save Plan
                </button>
              </form>
            )}

            {/* Sticky Month Filter Row + Today Button */}
            <div className="sticky top-[64px] z-20 -mx-4 px-4 py-2 bg-[#FAF7F2]/95 backdrop-blur-xs border-b border-[#E8E2D9]/70 flex items-center gap-2">
              <button
                type="button"
                onClick={handleJumpToday}
                className="shrink-0 min-h-[40px] px-3 rounded-full bg-[#EFE9DF] hover:bg-[#E5DCCD] border border-[#E8E2D9] text-xs font-bold text-[#15803D] whitespace-nowrap"
              >
                Today
              </button>
              <div className="flex-1 flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {PERIOD_OPTIONS.map((p) => {
                  const active = selectedPeriodId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPeriodId(p.id);
                        setSelectedDate(null);
                      }}
                      className={`shrink-0 min-h-[40px] px-3.5 rounded-full border text-xs font-bold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : 'bg-[#FFFFFF] text-[#57534E] border-[#E8E2D9] hover:bg-[#F3ECE1]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full Month-Days Calendar Grid */}
            {selectedPeriod.year > 0 && selectedPeriod.month > 0 && (
              <section className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-3.5 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#1C1917]">
                    {FULL_MONTH_NAMES[selectedPeriod.month]} {selectedPeriod.year}
                  </h2>
                  {selectedDate && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate(null)}
                      className="text-xs font-semibold text-[#15803D] underline"
                    >
                      Show whole month
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEKDAYS.map((wd) => (
                    <div key={wd} className="text-[11px] font-bold text-[#78716C] py-1">
                      {wd}
                    </div>
                  ))}
                  {monthGrid.map((day, i) => {
                    if (day === null) {
                      return <div key={`empty-${i}`} className="h-10" />;
                    }
                    const iso = `${selectedPeriod.year}-${pad2(selectedPeriod.month)}-${pad2(day)}`;
                    const dayFestivals = eventsByDay.get(iso) || [];
                    const dayPlans = plansByDay.get(iso) || [];
                    const isSelected = selectedDate === iso;
                    const isToday = iso === todayIso;

                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setSelectedDate(isSelected ? null : iso)}
                        className={`h-10 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#15803D] text-white'
                            : isToday
                              ? 'bg-[#EFE9DF] text-[#15803D] border border-[#15803D]/60 font-bold'
                              : 'hover:bg-[#F3ECE1] text-[#1C1917]'
                        }`}
                      >
                        <span>{day}</span>
                        {(dayFestivals.length > 0 || dayPlans.length > 0) && (
                          <span className="flex items-center gap-0.5">
                            {dayFestivals.length > 0 && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSelected
                                    ? 'bg-white'
                                    : getFestivalDotColor(dayFestivals[0].category)
                                }`}
                              />
                            )}
                            {dayPlans.length > 0 && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSelected ? 'bg-[#FDE68A]' : 'bg-[#2563EB]'
                                }`}
                              />
                            )}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 border-t border-[#E8E2D9] text-[11px] text-[#57534E]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#15803D]" /> Tribal Festival
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#B8860B]" /> Church
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#B45309]" /> Holiday
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#2563EB]" /> My Plan
                  </span>
                </div>

                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => openAddPlan(selectedDate)}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#EFE9DF] hover:bg-[#E5DCCD] border border-[#E8E2D9] text-[#1C1917] text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[#15803D]" />
                    <span>Add Plan for {formatDateDisplay(selectedDate)}</span>
                  </button>
                )}
              </section>
            )}

            {/* Personal Plans Section */}
            {filteredPlans.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  My Personal Plans ({filteredPlans.length})
                </h2>
                {filteredPlans.map((plan) => {
                  const displayDate = formatDateDisplay(plan.date);
                  return (
                    <article
                      key={plan.id}
                      className="rounded-2xl bg-[#FFFFFF] border border-[#BFDBFE] p-4 shadow-2xs space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#2563EB]">{displayDate}</p>
                          <h3 className="text-base font-bold text-[#1C1917] mt-0.5 break-words">
                            {plan.title}
                          </h3>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[11px] font-semibold text-[#1D4ED8]">
                            {plan.category}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePlan(plan.id)}
                          aria-label="Delete plan"
                          className="shrink-0 min-h-[48px] min-w-[48px] rounded-xl bg-[#FAF7F2] hover:bg-[#FEF2F2] text-[#78716C] hover:text-[#991B1B] inline-flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {plan.note && (
                        <p className="text-sm text-[#57534E] leading-relaxed">{plan.note}</p>
                      )}
                      {renderEventActions({
                        title: plan.title,
                        date: plan.date,
                        displayDate,
                        subtitle: plan.category,
                        note: plan.note || `${plan.category} plan`,
                      })}
                    </article>
                  );
                })}
              </section>
            )}

            {/* Festival & Holiday Cards */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
                {selectedDate
                  ? `Events on ${formatDateDisplay(selectedDate)}`
                  : selectedPeriod.year === 0
                    ? `All Dec 2026 – 2027 Events (${filteredEvents.length})`
                    : `${FULL_MONTH_NAMES[selectedPeriod.month]} ${selectedPeriod.year} Events (${filteredEvents.length})`}
              </h2>

              {filteredEvents.length === 0 ? (
                <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-5 text-center space-y-3">
                  <p className="text-sm text-[#57534E]">No listed festival on this date.</p>
                  <button
                    type="button"
                    onClick={() => openAddPlan(selectedDate || undefined)}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add a Personal Plan</span>
                  </button>
                </div>
              ) : (
                filteredEvents.map((ev) => (
                  <article
                    key={ev.id}
                    className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-4 shadow-2xs space-y-2"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveEvent(ev)}
                      className="w-full text-left space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#9A6E08]">{ev.displayDate}</p>
                          <h3 className="text-base font-bold text-[#1C1917] mt-0.5 leading-snug">
                            {ev.title}
                          </h3>
                          <p className="text-xs text-[#57534E] mt-0.5">{ev.district}</p>
                        </div>
                        <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-[#F3ECE1] border border-[#E8E2D9] text-[11px] font-semibold text-[#57534E]">
                          {ev.category}
                        </span>
                      </div>
                      <p className="text-sm text-[#57534E] leading-relaxed pt-1">{ev.note}</p>
                    </button>

                    {renderEventActions({
                      title: ev.title,
                      date: ev.date,
                      endDate: ev.endDate,
                      displayDate: ev.displayDate,
                      subtitle: ev.district,
                      note: ev.note,
                    })}
                  </article>
                ))
              )}
            </section>

            <SkyBillboardSlot />
          </>
        )}

        <TrustNoteFooter />
      </main>
    </div>
  );
}
