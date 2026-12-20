import type { ThemeId } from '../types/greeting';

export interface ThemeConfig {
  id: ThemeId;
  label: string;
  shortLabel: string;
  primaryColor: string;
  secondaryColor: string;
  cardBg: string;
  cardBorder: string;
  badgeBg: string;
  badgeText: string;
  defaultTitle: string;
  senderPrefix: string;
  recipientFieldLabel: string;
  recipientPlaceholder: string;
  defaultMessage: string;
  introButtonText: string;
  shareLinePrefix: string;
  ogImagePath: string;
  isMemorial?: boolean;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  christmas: {
    id: 'christmas',
    label: 'Christmas',
    shortLabel: 'Christmas',
    primaryColor: '#15803D',
    secondaryColor: '#991B1B',
    cardBg: '#FAF6F0',
    cardBorder: '#15803D',
    badgeBg: '#ECFDF5',
    badgeText: '#15803D',
    defaultTitle: 'Merry Christmas',
    senderPrefix: 'Christmas Greeting from',
    recipientFieldLabel: 'Recipient Name',
    recipientPlaceholder: 'e.g. Dear Friend',
    defaultMessage:
      'Wishing you peace, warmth, and joyful moments with loved ones this Christmas season.',
    introButtonText: 'Tap to View Message',
    shareLinePrefix: 'Merry Christmas',
    ogImagePath: '/og/christmas.png',
  },
  newyear: {
    id: 'newyear',
    label: 'New Year',
    shortLabel: 'New Year',
    primaryColor: '#D97706',
    secondaryColor: '#B45309',
    cardBg: '#FAF6F0',
    cardBorder: '#D97706',
    badgeBg: '#FEF3C7',
    badgeText: '#B45309',
    defaultTitle: 'Happy New Year',
    senderPrefix: 'New Year Wishes from',
    recipientFieldLabel: 'Recipient Name',
    recipientPlaceholder: 'e.g. Dear Friend',
    defaultMessage:
      'May the year ahead bring good health, bright opportunities, and lasting happiness.',
    introButtonText: 'Tap to View Message',
    shareLinePrefix: 'Happy New Year',
    ogImagePath: '/og/newyear.png',
  },
  birthday: {
    id: 'birthday',
    label: 'Birthday',
    shortLabel: 'Birthday',
    primaryColor: '#C2410C',
    secondaryColor: '#D97706',
    cardBg: '#FAF6F0',
    cardBorder: '#C2410C',
    badgeBg: '#FFEDD5',
    badgeText: '#C2410C',
    defaultTitle: 'Happy Birthday',
    senderPrefix: 'Birthday Wishes from',
    recipientFieldLabel: 'Recipient Name',
    recipientPlaceholder: 'e.g. Dear Friend',
    defaultMessage:
      'Celebrating you today! Wishing you a year filled with joy, laughter, and wonderful memories.',
    introButtonText: 'Tap to View Message',
    shareLinePrefix: 'Happy Birthday',
    ogImagePath: '/og/birthday.png',
  },
  anniversary: {
    id: 'anniversary',
    label: 'Anniversary',
    shortLabel: 'Anniversary',
    primaryColor: '#881337',
    secondaryColor: '#D97706',
    cardBg: '#FAF6F0',
    cardBorder: '#881337',
    badgeBg: '#FFE4E6',
    badgeText: '#881337',
    defaultTitle: 'Happy Anniversary',
    senderPrefix: 'Anniversary Wishes from',
    recipientFieldLabel: 'Recipient Name',
    recipientPlaceholder: 'e.g. Dear Couple',
    defaultMessage:
      'Wishing you both continued love, grace, and many more cherished years together.',
    introButtonText: 'Tap to View Message',
    shareLinePrefix: 'Happy Anniversary',
    ogImagePath: '/og/anniversary.png',
  },
  rip: {
    id: 'rip',
    label: 'RIP',
    shortLabel: 'In Memory',
    primaryColor: '#78716C',
    secondaryColor: '#57534E',
    cardBg: '#F3ECE1',
    cardBorder: '#78716C',
    badgeBg: '#EFE9DF',
    badgeText: '#57534E',
    defaultTitle: 'In Loving Memory',
    senderPrefix: 'A Memorial Tribute from',
    recipientFieldLabel: 'In Memory Of / To Family',
    recipientPlaceholder: 'e.g. In Memory Of a Beloved Soul',
    defaultMessage:
      'Holding you in our thoughts and prayers during this time. May cherished memories bring comfort and peace.',
    introButtonText: 'Tap to View Tribute',
    shareLinePrefix: 'In Loving Memory',
    ogImagePath: '/og/rip.png',
    isMemorial: true,
  },
  festival: {
    id: 'festival',
    label: 'Festival',
    shortLabel: 'Festival',
    primaryColor: '#B8860B',
    secondaryColor: '#15803D',
    cardBg: '#FAF6F0',
    cardBorder: '#B8860B',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    defaultTitle: 'Warm Festival Wishes',
    senderPrefix: 'Festival Greetings from',
    recipientFieldLabel: 'Recipient Name',
    recipientPlaceholder: 'e.g. Dear Friend',
    defaultMessage:
      'Wishing you and your family joy, peace, and warm festive moments.',
    introButtonText: 'Tap to View Message',
    shareLinePrefix: 'Festival Wishes',
    ogImagePath: '/og/newyear.png',
  },
  custom: {
    id: 'custom',
    label: 'Custom',
    shortLabel: 'Custom',
    primaryColor: '#15803D',
    secondaryColor: '#B8860B',
    cardBg: '#FAF7F2',
    cardBorder: '#15803D',
    badgeBg: '#ECFDF5',
    badgeText: '#15803D',
    defaultTitle: 'Special Wishes',
    senderPrefix: 'Warm Wishes from',
    recipientFieldLabel: 'Recipient Name',
    recipientPlaceholder: 'e.g. Dear Friend',
    defaultMessage:
      'Wishing you peace, joy, and bright blessings on this special day!',
    introButtonText: 'Tap to View Message',
    shareLinePrefix: 'Special Wishes',
    ogImagePath: '/og/newyear.png',
  },
};

export const THEME_ORDER: ThemeId[] = [
  'christmas',
  'newyear',
  'birthday',
  'anniversary',
  'festival',
  'rip',
  'custom',
];
