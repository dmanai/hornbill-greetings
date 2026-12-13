import React from 'react';
import type { ThemeId } from '../types/greeting';

interface IntroThemeArtworkProps {
  themeId: ThemeId;
  position: 'top' | 'bottom';
}

export const IntroThemeArtwork: React.FC<IntroThemeArtworkProps> = ({ themeId, position }) => {
  if (themeId === 'christmas') {
    return position === 'top' ? (
      <svg viewBox="0 0 280 76" className="w-full max-w-[260px] h-16 mx-auto" fill="none" aria-hidden="true">
        {/* Pine boughs & golden star */}
        <path d="M24 60 Q140 44 256 60" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M52 56 L40 42 M68 54 L60 39 M228 56 L240 42 M212 54 L220 39" stroke="#15803D" strokeWidth="2" strokeLinecap="round" />
        <polygon points="140,6 144,18 156,18 146,25 150,37 140,30 130,37 134,25 124,18 136,18" fill="#D97706" />
        {/* Prancing reindeer silhouette */}
        <g fill="#991B1B" transform="translate(95, 22)">
          <ellipse cx="44" cy="24" rx="14" ry="7" />
          <path d="M54 20 L62 8 L69 9 L64 16 L58 24 Z" />
          <circle cx="66" cy="9" r="3.5" />
          <path d="M64 6 L61 0 M64 4 L68 1 M67 6 L72 2" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M35 28 L28 40 M41 29 L38 41 M51 28 L58 38 M55 26 L66 33" stroke="#991B1B" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="29" cy="22" r="2.2" />
        </g>
      </svg>
    ) : (
      <svg viewBox="0 0 260 58" className="w-full max-w-[230px] h-12 mx-auto" fill="none" aria-hidden="true">
        {/* Crimson ribbon */}
        <path d="M38 14 Q130 28 222 14" stroke="#991B1B" strokeWidth="3" strokeLinecap="round" />
        {/* Golden Christmas bells */}
        <g transform="translate(106, 12)">
          <path d="M12 10 C6 10 4 22 2 28 L22 28 C20 22 18 10 12 10 Z" fill="#D97706" />
          <circle cx="12" cy="30" r="2.5" fill="#991B1B" />
        </g>
        <g transform="translate(130, 12)">
          <path d="M12 10 C6 10 4 22 2 28 L22 28 C20 22 18 10 12 10 Z" fill="#B45309" />
          <circle cx="12" cy="30" r="2.5" fill="#991B1B" />
        </g>
        {/* Holly leaves & berries */}
        <ellipse cx="116" cy="14" rx="8" ry="4" transform="rotate(-25 116 14)" fill="#15803D" />
        <ellipse cx="144" cy="14" rx="8" ry="4" transform="rotate(25 144 14)" fill="#15803D" />
        <circle cx="130" cy="15" r="3" fill="#991B1B" />
        <circle cx="125" cy="18" r="2.3" fill="#991B1B" />
        <circle cx="135" cy="18" r="2.3" fill="#991B1B" />
      </svg>
    );
  }

  if (themeId === 'newyear') {
    return position === 'top' ? (
      <svg viewBox="0 0 280 72" className="w-full max-w-[250px] h-15 mx-auto" fill="none" aria-hidden="true">
        {/* Center starburst firework */}
        <g stroke="#D97706" strokeWidth="2.2" strokeLinecap="round">
          <line x1="140" y1="8" x2="140" y2="56" />
          <line x1="116" y1="32" x2="164" y2="32" />
          <line x1="123" y1="15" x2="157" y2="49" />
          <line x1="157" y1="15" x2="123" y2="49" />
        </g>
        <circle cx="140" cy="32" r="5" fill="#B45309" />
        {/* Side sparkles */}
        <g stroke="#B45309" strokeWidth="1.8" strokeLinecap="round">
          <line x1="62" y1="22" x2="62" y2="46" />
          <line x1="50" y1="34" x2="74" y2="34" />
          <line x1="218" y1="22" x2="218" y2="46" />
          <line x1="206" y1="34" x2="230" y2="34" />
        </g>
        <circle cx="92" cy="18" r="2.5" fill="#D97706" />
        <circle cx="188" cy="18" r="2.5" fill="#D97706" />
      </svg>
    ) : (
      <svg viewBox="0 0 260 58" className="w-full max-w-[220px] h-12 mx-auto" fill="none" aria-hidden="true">
        {/* Festive golden ribbon */}
        <path d="M36 42 Q130 54 224 42" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
        {/* Clinking champagne flutes */}
        <g stroke="#B45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M108 12 L118 12 L116 26 C115 29 111 29 110 26 Z" fill="#FEF3C7" />
          <line x1="113" y1="29" x2="113" y2="41" />
          <line x1="107" y1="41" x2="119" y2="41" />
          <path d="M142 12 L152 12 L150 26 C149 29 145 29 144 26 Z" fill="#FEF3C7" />
          <line x1="147" y1="29" x2="147" y2="41" />
          <line x1="141" y1="41" x2="153" y2="41" />
        </g>
        <polygon points="130,6 132,12 138,14 132,16 130,22 128,16 122,14 128,12" fill="#D97706" />
      </svg>
    );
  }

  if (themeId === 'birthday') {
    return position === 'top' ? (
      <svg viewBox="0 0 280 72" className="w-full max-w-[260px] h-15 mx-auto" fill="none" aria-hidden="true">
        {/* Bunting flags */}
        <path d="M22 14 Q140 28 258 14" stroke="#B45309" strokeWidth="2" />
        <polygon points="48,17 70,19 59,37" fill="#C2410C" />
        <polygon points="88,20 110,21 99,39" fill="#D97706" />
        <polygon points="129,21 151,21 140,40" fill="#15803D" />
        <polygon points="170,21 192,20 181,39" fill="#D97706" />
        <polygon points="210,19 232,17 221,37" fill="#C2410C" />
        {/* Floating balloons */}
        <ellipse cx="32" cy="44" rx="10" ry="13" fill="#C2410C" fillOpacity="0.9" />
        <line x1="32" y1="57" x2="32" y2="69" stroke="#78716C" strokeWidth="1.4" />
        <ellipse cx="248" cy="44" rx="10" ry="13" fill="#D97706" fillOpacity="0.9" />
        <line x1="248" y1="57" x2="248" y2="69" stroke="#78716C" strokeWidth="1.4" />
      </svg>
    ) : (
      <svg viewBox="0 0 260 58" className="w-full max-w-[220px] h-12 mx-auto" fill="none" aria-hidden="true">
        {/* Birthday cake */}
        <rect x="106" y="26" width="48" height="20" rx="4" fill="#FFEDD5" stroke="#C2410C" strokeWidth="2" />
        <path d="M106 33 Q114 38 122 33 Q130 38 138 33 Q146 38 154 33" stroke="#C2410C" strokeWidth="2" />
        <line x1="122" y1="16" x2="122" y2="26" stroke="#D97706" strokeWidth="2.5" />
        <line x1="138" y1="16" x2="138" y2="26" stroke="#D97706" strokeWidth="2.5" />
        <circle cx="122" cy="12" r="3" fill="#D97706" />
        <circle cx="138" cy="12" r="3" fill="#C2410C" />
        {/* Confetti flourish */}
        <circle cx="76" cy="24" r="3" fill="#D97706" />
        <circle cx="88" cy="38" r="2.5" fill="#15803D" />
        <circle cx="184" cy="24" r="3" fill="#C2410C" />
        <circle cx="172" cy="38" r="2.5" fill="#D97706" />
      </svg>
    );
  }

  if (themeId === 'anniversary') {
    return position === 'top' ? (
      <svg viewBox="0 0 280 72" className="w-full max-w-[250px] h-15 mx-auto" fill="none" aria-hidden="true">
        {/* Botanical rose vine */}
        <path d="M26 36 Q74 26 106 36" stroke="#15803D" strokeWidth="2" strokeOpacity="0.7" />
        <path d="M174 36 Q206 26 254 36" stroke="#15803D" strokeWidth="2" strokeOpacity="0.7" />
        <ellipse cx="64" cy="26" rx="9" ry="4" fill="#15803D" fillOpacity="0.75" />
        <ellipse cx="216" cy="26" rx="9" ry="4" fill="#15803D" fillOpacity="0.75" />
        {/* Intertwined golden rings */}
        <circle cx="130" cy="36" r="17" stroke="#D97706" strokeWidth="3.5" />
        <circle cx="150" cy="36" r="17" stroke="#881337" strokeWidth="3.5" />
      </svg>
    ) : (
      <svg viewBox="0 0 260 56" className="w-full max-w-[220px] h-11 mx-auto" fill="none" aria-hidden="true">
        {/* Delicate floral heart flourish */}
        <path
          d="M130 44 C130 44 110 31 110 20 C110 14 115 10 121 10 C125 10 128 12 130 15 C132 12 135 10 139 10 C145 10 150 14 150 20 C150 31 130 44 130 44 Z"
          fill="#FFE4E6"
          stroke="#881337"
          strokeWidth="2.2"
        />
        <path d="M58 28 Q84 22 100 28" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M160 28 Q176 22 202 28" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="80" cy="26" r="2.5" fill="#881337" />
        <circle cx="180" cy="26" r="2.5" fill="#881337" />
      </svg>
    );
  }

  // RIP / In Loving Memory (calm, respectful warm stone & silver palette)
  return position === 'top' ? (
    <svg viewBox="0 0 280 72" className="w-full max-w-[250px] h-15 mx-auto" fill="none" aria-hidden="true">
      {/* Gentle rays */}
      <g stroke="#A8A29E" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.65">
        <line x1="140" y1="8" x2="140" y2="18" />
        <line x1="116" y1="14" x2="122" y2="22" />
        <line x1="164" y1="14" x2="158" y2="22" />
      </g>
      {/* Peaceful dove silhouette */}
      <path
        d="M116 42 C124 34 132 24 140 24 C146 24 150 29 156 26 C160 24 166 26 164 31 C160 36 154 40 148 44 C140 49 126 50 116 42 Z"
        fill="#FAF7F2"
        stroke="#78716C"
        strokeWidth="2"
      />
      <path d="M132 28 C126 18 114 16 106 20 C114 26 122 32 128 34" fill="#FAF7F2" stroke="#78716C" strokeWidth="1.8" />
      <circle cx="158" cy="28" r="1.2" fill="#57534E" />
    </svg>
  ) : (
    <svg viewBox="0 0 260 56" className="w-full max-w-[220px] h-11 mx-auto" fill="none" aria-hidden="true">
      {/* Serene olive branch */}
      <path d="M44 34 Q130 42 216 34" stroke="#78716C" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="78" cy="28" rx="8" ry="3.5" transform="rotate(-15 78 28)" fill="#A8A29E" fillOpacity="0.7" />
      <ellipse cx="96" cy="40" rx="8" ry="3.5" transform="rotate(15 96 40)" fill="#A8A29E" fillOpacity="0.7" />
      <ellipse cx="164" cy="40" rx="8" ry="3.5" transform="rotate(-15 164 40)" fill="#A8A29E" fillOpacity="0.7" />
      <ellipse cx="182" cy="28" rx="8" ry="3.5" transform="rotate(15 182 28)" fill="#A8A29E" fillOpacity="0.7" />
      {/* Soft candle glow */}
      <rect x="125" y="24" width="10" height="16" rx="2" fill="#FAF7F2" stroke="#78716C" strokeWidth="1.6" />
      <circle cx="130" cy="16" r="6" fill="#D97706" fillOpacity="0.18" />
      <path d="M130 12 C133 16 132 20 130 20 C128 20 127 16 130 12 Z" fill="#D97706" fillOpacity="0.85" />
    </svg>
  );
};
