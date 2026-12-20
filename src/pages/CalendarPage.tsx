import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { AppTopBar } from '../components/AppTopBar';
import { SkyBillboardSlot } from '../components/SkyBillboardSlot';
import { TrustNoteFooter } from '../components/TrustNoteFooter';
import {
  CALENDAR_MONTHS,
  NAGALAND_CALENDAR_2027,
  type NagalandCalendarEvent,
} from '../data/nagalandCalendar2027';

export function CalendarPage() {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0 = All
  const [activeEvent, setActiveEvent] = useState<NagalandCalendarEvent | null>(null);

  const filteredEvents = useMemo(() => {
    if (selectedMonth === 0) return NAGALAND_CALENDAR_2027;
    return NAGALAND_CALENDAR_2027.filter((ev) => ev.month === selectedMonth);
  }, [selectedMonth]);

  const handleMakeGreet = (ev: NagalandCalendarEvent) => {
    const params = new URLSearchParams({
      type: 'festival',
      title: ev.title,
      date: ev.displayDate,
    });
    navigate(`/?${params.toString()}`);
  };

  const handleShareCalendarCard = (ev: NagalandCalendarEvent) => {
    const text = [
      `📅 ${ev.displayDate} — ${ev.title}`,
      `📍 ${ev.district}`,
      ev.note,
      '',
      'Sky Billboard: https://sky.hornbillaistudio.in',
      'Enquiry: https://wa.me/919862009008',
    ].join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1F2421]">
      <AppTopBar />

      <main className="w-full max-w-md mx-auto px-4 pt-4 pb-8 space-y-4">
        {activeEvent ? (
          <>
            <button
              type="button"
              onClick={() => setActiveEvent(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#1F2421]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to 2027 Calendar</span>
            </button>

            <article className="rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] p-5 shadow-xs space-y-4">
              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-1 rounded-full bg-[#F3ECE1] text-[11px] font-bold text-[#B8860B]">
                  {activeEvent.category}
                </span>
                <h1 className="font-display text-2xl font-bold text-[#1F2421] leading-tight">
                  {activeEvent.title}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534E] pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#B8860B]" />
                    {activeEvent.displayDate}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#B8860B]" />
                    {activeEvent.district}
                  </span>
                </div>
              </div>

              <p className="text-sm text-[#1F2421] leading-relaxed border-t border-[#E8E2D9] pt-3">
                {activeEvent.note}
              </p>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleMakeGreet(activeEvent)}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#B8860B] hover:bg-[#9E7309] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Make a Greet for this Date</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShareCalendarCard(activeEvent)}
                  className="w-full min-h-[44px] px-4 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#1F2421] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#15803D]" />
                  <span>Share Calendar Card</span>
                </button>
              </div>
            </article>

            <SkyBillboardSlot />
          </>
        ) : (
          <>
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold text-[#1F2421]">
                2027 Nagaland Calendar
              </h1>
              <p className="text-xs text-[#57534E]">
                State holidays, church festivals, tribal celebrations &amp; local market notes.
              </p>
            </div>

            {/* Month Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
              {CALENDAR_MONTHS.map((label, idx) => {
                const active = selectedMonth === idx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSelectedMonth(idx)}
                    className={`shrink-0 min-h-[34px] px-3 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#1F2421] text-[#FAF7F2] border-[#1F2421]'
                        : 'bg-[#FFFFFF] text-[#57534E] border-[#E8E2D9] hover:bg-[#F3ECE1]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Clean Chronological List */}
            <div className="space-y-2">
              {filteredEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setActiveEvent(ev)}
                  className="w-full text-left rounded-2xl bg-[#FFFFFF] border border-[#E8E2D9] hover:border-[#B8860B]/60 p-3.5 shadow-2xs transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#B8860B]">{ev.displayDate}</p>
                      <h2 className="text-sm font-bold text-[#1F2421] mt-0.5">{ev.title}</h2>
                      <p className="text-xs text-[#57534E] mt-0.5 truncate">{ev.district}</p>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E8E2D9] text-[10px] font-semibold text-[#57534E]">
                      {ev.category}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <SkyBillboardSlot compact />
          </>
        )}

        <TrustNoteFooter />
      </main>
    </div>
  );
}
