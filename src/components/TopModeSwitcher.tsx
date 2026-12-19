import { useNavigate } from 'react-router-dom';
import type { XmasMode } from '../types/xmas';

export type ActiveTopTab = '2d' | 'tree' | 'nativity' | null;

interface TopModeSwitcherProps {
  activeTab: ActiveTopTab;
  variant: 'light' | 'dark';
  onSelectXmasMode?: (mode: XmasMode) => void;
}

export function TopModeSwitcher({
  activeTab,
  variant,
  onSelectXmasMode,
}: TopModeSwitcherProps) {
  const navigate = useNavigate();

  const isLight = variant === 'light';
  const shellClass = isLight
    ? 'bg-[#EFE9DF] border-[#D6CFC4]'
    : 'bg-white/10 border-white/15';

  const getBtnClass = (isActive: boolean) => {
    if (isActive) {
      return isLight
        ? 'bg-[#1C1917] text-[#FAF7F2] shadow-sm'
        : 'bg-[#FEF3C7] text-[#0F172A] shadow-sm';
    }
    return isLight
      ? 'text-[#57534E] hover:text-[#1C1917] hover:bg-black/5'
      : 'text-[#CBD5E1] hover:text-white hover:bg-white/10';
  };

  const handleXmasClick = (mode: XmasMode) => {
    if (onSelectXmasMode) {
      onSelectXmasMode(mode);
    } else {
      navigate(`/xmas?mode=${mode}`);
    }
  };

  return (
    <nav
      aria-label="Greeting Studio Modes"
      className={`w-full grid grid-cols-3 gap-1 p-1 rounded-2xl border ${shellClass}`}
    >
      <button
        type="button"
        onClick={() => navigate('/')}
        className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold tracking-normal whitespace-nowrap transition-colors ${getBtnClass(
          activeTab === '2d'
        )}`}
      >
        2D
      </button>
      <button
        type="button"
        onClick={() => handleXmasClick('tree')}
        className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold tracking-normal whitespace-nowrap transition-colors ${getBtnClass(
          activeTab === 'tree'
        )}`}
      >
        4D Greet
      </button>
      <button
        type="button"
        onClick={() => handleXmasClick('nativity')}
        className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold tracking-normal whitespace-nowrap transition-colors ${getBtnClass(
          activeTab === 'nativity'
        )}`}
      >
        4D Wishes
      </button>
    </nav>
  );
}
