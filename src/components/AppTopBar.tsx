import { useLocation, useNavigate } from 'react-router-dom';

type TabKey = 'greet' | 'wishes' | 'calendar' | 'local';

const TABS: Array<{ key: TabKey; label: string; path: string }> = [
  { key: 'greet', label: 'Greet', path: '/' },
  { key: 'wishes', label: 'Live Wishes', path: '/wishes' },
  { key: 'calendar', label: 'Calendar', path: '/calendar' },
  { key: 'local', label: 'Local', path: '/local' },
];

export function AppTopBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const activeKey: TabKey =
    pathname.startsWith('/wishes') || pathname.startsWith('/xmas')
      ? 'wishes'
      : pathname.startsWith('/calendar')
        ? 'calendar'
        : pathname.startsWith('/local')
          ? 'local'
          : 'greet';

  return (
    <header className="sticky top-0 z-40 w-full h-12 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E8E2D9]">
      <nav
        aria-label="Primary Navigation"
        className="w-full max-w-md mx-auto h-full px-2 grid grid-cols-4 items-center gap-1"
      >
        {TABS.map((tab) => {
          const isActive = activeKey === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`h-9 rounded-xl text-[12px] sm:text-[13px] font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-[#1F2421] text-[#FAF7F2] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1F2421] hover:bg-[#EFEAE1]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
