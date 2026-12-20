import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Calendar, Search, Sparkles, Store, X } from 'lucide-react';
import { NAGALAND_CALENDAR_2027 } from '../data/nagalandCalendar2027';
import {
  EDEN_ANCHOR_BUSINESSES,
  fetchLocalBusinesses,
  type LocalBusiness,
} from '../lib/localBusinesses';

type TabKey = 'greet' | 'wishes' | 'calendar' | 'local';

const TABS: Array<{
  key: TabKey;
  label: string;
  path: string;
  inactiveClass: string;
  activeClass: string;
}> = [
  {
    key: 'greet',
    label: 'Greet',
    path: '/',
    inactiveClass: 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D] hover:bg-[#BBF7D0]',
    activeClass: 'bg-[#15803D] border-[#15803D] text-white shadow-md',
  },
  {
    key: 'wishes',
    label: 'Live Wishes',
    path: '/wishes',
    inactiveClass: 'bg-[#FEF3C7] border-[#FCD34D] text-[#78350F] hover:bg-[#FDE68A]',
    activeClass: 'bg-[#B45309] border-[#B45309] text-white shadow-md',
  },
  {
    key: 'calendar',
    label: 'Calendar',
    path: '/calendar',
    inactiveClass: 'bg-[#DBEAFE] border-[#93C5FD] text-[#1E3A8A] hover:bg-[#BFDBFE]',
    activeClass: 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-md',
  },
  {
    key: 'local',
    label: 'Local',
    path: '/local',
    inactiveClass: 'bg-[#FEE2E2] border-[#FCA5A5] text-[#7F1D1D] hover:bg-[#FECACA]',
    activeClass: 'bg-[#B91C1C] border-[#B91C1C] text-white shadow-md',
  },
];

const GREET_SEARCH_ITEMS = [
  { id: 'goodmorning', label: 'Good Morning & Blessing', subtitle: 'Daily blessing card' },
  { id: 'birthday', label: 'Birthday', subtitle: 'Warm birthday wishes card' },
  { id: 'wedding', label: 'Wedding', subtitle: 'Wedding greeting card' },
  { id: 'thankyou', label: 'Thank You', subtitle: 'Appreciation card' },
  { id: 'festival', label: 'Festival', subtitle: 'Seasonal & tribal festival card' },
  { id: 'anniversary', label: 'Anniversary', subtitle: 'Anniversary card' },
  { id: 'churchprayer', label: 'Church Prayer', subtitle: 'Prayer & blessing card' },
  { id: 'rip', label: 'RIP / In Loving Memory', subtitle: 'Memorial tribute card' },
];

export function AppTopBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [approvedLocal, setApprovedLocal] = useState<LocalBusiness[]>(EDEN_ANCHOR_BUSINESSES);

  const activeKey: TabKey =
    pathname.startsWith('/wishes') || pathname.startsWith('/xmas')
      ? 'wishes'
      : pathname.startsWith('/calendar')
        ? 'calendar'
        : pathname.startsWith('/local')
          ? 'local'
          : 'greet';

  useEffect(() => {
    if (!searchOpen) return;
    fetchLocalBusinesses().then((list) => {
      const dbApproved = list.filter((b) => b.status === 'approved');
      setApprovedLocal([...EDEN_ANCHOR_BUSINESSES, ...dbApproved]);
    });
  }, [searchOpen]);

  const q = queryText.trim().toLowerCase();

  const greetMatches = useMemo(() => {
    if (!q) return GREET_SEARCH_ITEMS.slice(0, 4);
    return GREET_SEARCH_ITEMS.filter(
      (i) => i.label.toLowerCase().includes(q) || i.subtitle.toLowerCase().includes(q)
    );
  }, [q]);

  const calendarMatches = useMemo(() => {
    if (!q) return NAGALAND_CALENDAR_2027.slice(0, 4);
    return NAGALAND_CALENDAR_2027.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.district.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q) ||
        ev.displayDate.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [q]);

  const localMatches = useMemo(() => {
    if (!q) return approvedLocal.slice(0, 3);
    return approvedLocal
      .filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.city.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [q, approvedLocal]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full min-h-[60px] py-2 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E8E2D9]">
        <div className="w-full max-w-md mx-auto px-2 flex items-center gap-1.5 sm:gap-2">
          <nav
            aria-label="Primary Navigation"
            className="flex-1 min-w-0 grid grid-cols-4 gap-1.5 sm:gap-2"
          >
            {TABS.map((tab) => {
              const isActive = activeKey === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => navigate(tab.path)}
                  className={`min-h-[44px] px-1.5 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-center text-center leading-tight shadow-sm active:scale-95 transition ${
                    isActive ? tab.activeClass : tab.inactiveClass
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search greetings, calendar, and local directory"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#EFE9DF] border-2 border-[#DFD6C7] flex items-center justify-center text-[#1C1917] shadow-sm active:scale-95 hover:bg-[#E5DDD0] transition shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Unified Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex flex-col items-center p-3">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] shadow-xl overflow-hidden flex flex-col max-h-[85dvh]">
            <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#E8E2D9]">
              <Search className="w-4 h-4 text-[#78716C] shrink-0" />
              <input
                type="text"
                autoFocus
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search occasions, festivals, businesses..."
                className="flex-1 min-w-0 text-base text-[#1C1917] placeholder:text-[#78716C] bg-transparent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQueryText('');
                }}
                aria-label="Close search"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#EFE9DF] text-[#1C1917] inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-3 space-y-4">
              {greetMatches.length > 0 && (
                <section className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C] px-1">
                    Greet Templates
                  </p>
                  {greetMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/?type=${item.id}`);
                      }}
                      className="w-full min-h-[48px] text-left px-3 py-2 rounded-xl hover:bg-[#FAF7F2] border border-transparent hover:border-[#E8E2D9] flex items-center gap-2.5"
                    >
                      <Sparkles className="w-4 h-4 text-[#15803D] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1C1917] truncate">{item.label}</p>
                        <p className="text-xs text-[#78716C] truncate">{item.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </section>
              )}

              {calendarMatches.length > 0 && (
                <section className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C] px-1">
                    2027 Nagaland Calendar
                  </p>
                  {calendarMatches.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(
                          `/?type=festival&title=${encodeURIComponent(ev.title)}&date=${encodeURIComponent(ev.displayDate)}`
                        );
                      }}
                      className="w-full min-h-[48px] text-left px-3 py-2 rounded-xl hover:bg-[#FAF7F2] border border-transparent hover:border-[#E8E2D9] flex items-center gap-2.5"
                    >
                      <Calendar className="w-4 h-4 text-[#15803D] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1C1917] truncate">{ev.title}</p>
                        <p className="text-xs text-[#78716C] truncate">
                          {ev.displayDate} • {ev.district}
                        </p>
                      </div>
                    </button>
                  ))}
                </section>
              )}

              {localMatches.length > 0 && (
                <section className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#78716C] px-1">
                    Local Directory
                  </p>
                  {localMatches.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate('/local');
                      }}
                      className="w-full min-h-[48px] text-left px-3 py-2 rounded-xl hover:bg-[#FAF7F2] border border-transparent hover:border-[#E8E2D9] flex items-center gap-2.5"
                    >
                      <Store className="w-4 h-4 text-[#15803D] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1C1917] truncate">{b.name}</p>
                        <p className="text-xs text-[#78716C] truncate">
                          {b.city} • {b.category}
                        </p>
                      </div>
                    </button>
                  ))}
                </section>
              )}

              {greetMatches.length === 0 &&
                calendarMatches.length === 0 &&
                localMatches.length === 0 && (
                  <p className="text-sm text-[#78716C] text-center py-6">
                    No matching occasions, dates, or businesses found.
                  </p>
                )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
