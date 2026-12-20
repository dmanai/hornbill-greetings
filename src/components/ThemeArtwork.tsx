import type { ThemeId } from '../types/greeting';

interface ThemeArtworkProps {
  themeId: ThemeId;
  className?: string;
}

export function ThemeArtwork({ themeId, className = 'w-full h-14' }: ThemeArtworkProps) {
  switch (themeId) {
    case 'christmas':
      return (
        <svg viewBox="0 0 320 64" className={className} fill="none" aria-hidden="true">
          <path d="M16 10 Q160 28 304 10" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="64" y1="15" x2="64" y2="34" stroke="#15803D" strokeWidth="2" />
          <circle cx="64" cy="42" r="10" fill="#991B1B" />
          <circle cx="61" cy="39" r="2.5" fill="#FAF7F2" fillOpacity="0.5" />
          <line x1="256" y1="15" x2="256" y2="34" stroke="#15803D" strokeWidth="2" />
          <circle cx="256" cy="42" r="10" fill="#991B1B" />
          <circle cx="253" cy="39" r="2.5" fill="#FAF7F2" fillOpacity="0.5" />
          <polygon
            points="160,12 165,26 179,26 168,35 172,49 160,40 148,49 152,35 141,26 155,26"
            fill="#D97706"
          />
        </svg>
      );

    case 'newyear':
      return (
        <svg viewBox="0 0 320 64" className={className} fill="none" aria-hidden="true">
          <g stroke="#D97706" strokeWidth="2" strokeLinecap="round">
            <line x1="64" y1="14" x2="64" y2="50" />
            <line x1="46" y1="32" x2="82" y2="32" />
            <line x1="51" y1="19" x2="77" y2="45" />
            <line x1="77" y1="19" x2="51" y2="45" />
          </g>
          <circle cx="64" cy="32" r="4" fill="#B45309" />
          <g stroke="#D97706" strokeWidth="2" strokeLinecap="round">
            <line x1="256" y1="14" x2="256" y2="50" />
            <line x1="238" y1="32" x2="274" y2="32" />
            <line x1="243" y1="19" x2="269" y2="45" />
            <line x1="269" y1="19" x2="243" y2="45" />
          </g>
          <circle cx="256" cy="32" r="4" fill="#B45309" />
          <polygon
            points="160,10 164,26 180,30 164,34 160,50 156,34 140,30 156,26"
            fill="#D97706"
          />
        </svg>
      );

    case 'birthday':
      return (
        <svg viewBox="0 0 320 64" className={className} fill="none" aria-hidden="true">
          <path d="M16 12 Q160 22 304 12" stroke="#B45309" strokeWidth="2" />
          <polygon points="36,14 68,15 52,40" fill="#C2410C" />
          <polygon points="84,16 116,17 100,42" fill="#D97706" />
          <polygon points="144,17 176,17 160,44" fill="#15803D" />
          <polygon points="204,17 236,16 220,42" fill="#D97706" />
          <polygon points="252,15 284,14 268,40" fill="#C2410C" />
        </svg>
      );

    case 'anniversary':
      return (
        <svg viewBox="0 0 320 64" className={className} fill="none" aria-hidden="true">
          <line x1="32" y1="32" x2="112" y2="32" stroke="#15803D" strokeWidth="2" strokeOpacity="0.65" />
          <ellipse cx="72" cy="24" rx="10" ry="4" fill="#15803D" fillOpacity="0.7" />
          <line x1="208" y1="32" x2="288" y2="32" stroke="#15803D" strokeWidth="2" strokeOpacity="0.65" />
          <ellipse cx="248" cy="24" rx="10" ry="4" fill="#15803D" fillOpacity="0.7" />
          <circle cx="148" cy="32" r="16" stroke="#D97706" strokeWidth="3.5" />
          <circle cx="172" cy="32" r="16" stroke="#881337" strokeWidth="3.5" />
        </svg>
      );

    case 'rip':
      return (
        <svg viewBox="0 0 320 64" className={className} fill="none" aria-hidden="true">
          <line x1="76" y1="32" x2="244" y2="32" stroke="#78716C" strokeWidth="2" />
          <ellipse cx="110" cy="24" rx="10" ry="4.5" fill="#78716C" fillOpacity="0.75" />
          <ellipse cx="136" cy="40" rx="10" ry="4.5" fill="#78716C" fillOpacity="0.75" />
          <ellipse cx="184" cy="40" rx="10" ry="4.5" fill="#78716C" fillOpacity="0.75" />
          <ellipse cx="210" cy="24" rx="10" ry="4.5" fill="#78716C" fillOpacity="0.75" />
          <circle cx="160" cy="32" r="5" fill="#A8A29E" />
        </svg>
      );

    case 'festival':
    case 'custom':
    default:
      return (
        <svg viewBox="0 0 320 64" className={className} fill="none" aria-hidden="true">
          <line x1="28" y1="32" x2="124" y2="32" stroke="#B8860B" strokeWidth="2" strokeOpacity="0.6" />
          <line x1="196" y1="32" x2="292" y2="32" stroke="#B8860B" strokeWidth="2" strokeOpacity="0.6" />
          <circle cx="128" cy="32" r="4" fill="#15803D" fillOpacity="0.75" />
          <circle cx="192" cy="32" r="4" fill="#15803D" fillOpacity="0.75" />
          <polygon
            points="160,10 165,25 180,25 168,34 173,49 160,40 147,49 152,34 140,25 155,25"
            fill="#B8860B"
          />
        </svg>
      );
  }
}
