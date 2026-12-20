export type CalendarCategory =
  | 'State Holiday'
  | 'Church'
  | 'Tribal Festival'
  | 'School / Market';

export interface NagalandCalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  endDate?: string; // optional YYYY-MM-DD
  displayDate: string;
  year?: number; // defaults to 2027
  month: number; // 1..12
  day: number; // 1..31
  title: string;
  category: CalendarCategory;
  district: string;
  note: string;
  greetPrompt?: string;
}

export const CALENDAR_MONTHS = [
  'All',
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const FULL_MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const NAGALAND_CALENDAR_2027: NagalandCalendarEvent[] = [
  // December 2026
  {
    id: '2026-12-01-hornbill',
    date: '2026-12-01',
    endDate: '2026-12-10',
    displayDate: '1–10 Dec 2026',
    year: 2026,
    month: 12,
    day: 1,
    title: 'Hornbill Festival 2026',
    category: 'Tribal Festival',
    district: 'Kisama, Kohima',
    note: 'Festival of Festivals uniting all Naga tribes in song, dance, and craft.',
    greetPrompt: 'Share the joy of the Hornbill Festival 2026!',
  },
  {
    id: '2026-12-23',
    date: '2026-12-23',
    endDate: '2026-12-31',
    displayDate: '23–31 Dec 2026',
    year: 2026,
    month: 12,
    day: 23,
    title: 'Christmas Break 2026',
    category: 'Church',
    district: 'All Nagaland',
    note: 'Statewide Christmas holiday week, carols, and family gatherings.',
  },
  {
    id: '2026-12-25',
    date: '2026-12-25',
    displayDate: '25 Dec 2026',
    year: 2026,
    month: 12,
    day: 25,
    title: 'Christmas Day 2026',
    category: 'Church',
    district: 'All Nagaland',
    note: 'Joyful celebration of the birth of Christ across Nagaland.',
    greetPrompt: 'Christmas is coming — send warm wishes to loved ones!',
  },
  {
    id: '2026-12-31',
    date: '2026-12-31',
    displayDate: '31 Dec 2026',
    year: 2026,
    month: 12,
    day: 31,
    title: "New Year's Eve 2026",
    category: 'Church',
    district: 'All Nagaland',
    note: 'Watchnight services and thanksgiving as we welcome 2027.',
    greetPrompt: "Share warm New Year's Eve blessings with family and friends!",
  },
  // 2027 Events
  {
    id: '2027-01-01',
    date: '2027-01-01',
    displayDate: '1 Jan 2027',
    month: 1,
    day: 1,
    title: "New Year's Day",
    category: 'State Holiday',
    district: 'All Nagaland',
    note: 'Statewide public holiday and church thanksgiving services.',
    greetPrompt: 'Greet your family and friends with New Year blessings!',
  },
  {
    id: '2027-01-26',
    date: '2027-01-26',
    displayDate: '26 Jan 2027',
    month: 1,
    day: 26,
    title: 'Republic Day',
    category: 'State Holiday',
    district: 'All Nagaland',
    note: 'National celebration with district parades and programs.',
    greetPrompt: 'Share warm Republic Day greetings with your community.',
  },
  {
    id: '2027-02-01',
    date: '2027-02-01',
    displayDate: '1 Feb 2027',
    month: 2,
    day: 1,
    title: 'New Academic Session Begins',
    category: 'School / Market',
    district: 'Kohima / Dimapur / Chümoukedima',
    note: 'Schools reopen across most districts for the 2027 term.',
  },
  {
    id: '2027-02-25',
    date: '2027-02-25',
    displayDate: '25 Feb 2027',
    month: 2,
    day: 25,
    title: 'Sekrenyi Festival',
    category: 'Tribal Festival',
    district: 'Kohima & Chümoukedima',
    note: 'Angami festival of purification, feast, and community songs.',
    greetPrompt: 'Greet your Angami friends this Sekrenyi!',
  },
  {
    id: '2027-03-26',
    date: '2027-03-26',
    displayDate: '26 Mar 2027',
    month: 3,
    day: 26,
    title: 'Good Friday',
    category: 'Church',
    district: 'All Nagaland',
    note: 'Solemn day of prayer, reflection, and church observance.',
    greetPrompt: 'Share a quiet Good Friday prayer with loved ones.',
  },
  {
    id: '2027-03-28',
    date: '2027-03-28',
    displayDate: '28 Mar 2027',
    month: 3,
    day: 28,
    title: 'Easter Sunday',
    category: 'Church',
    district: 'All Nagaland',
    note: 'Resurrection Sunday celebrated with dawn services across towns.',
    greetPrompt: 'Share joyful Easter blessings today!',
  },
  {
    id: '2027-04-01',
    date: '2027-04-01',
    displayDate: '1 Apr 2027',
    month: 4,
    day: 1,
    title: 'Aoleang Festival',
    category: 'Tribal Festival',
    district: 'Mon',
    note: 'Konyak spring festival welcoming the new agricultural season.',
    greetPrompt: 'Greet your Konyak friends on Aoleang!',
  },
  {
    id: '2027-04-14',
    date: '2027-04-14',
    displayDate: '14 Apr 2027',
    month: 4,
    day: 14,
    title: 'Mid-Week Local Market Day',
    category: 'School / Market',
    district: 'Dimapur & Chümoukedima',
    note: 'Fresh hill produce, organic vegetables, and local crafts.',
  },
  {
    id: '2027-05-01',
    date: '2027-05-01',
    displayDate: '1 May 2027',
    month: 5,
    day: 1,
    title: 'Moatsü Festival',
    category: 'Tribal Festival',
    district: 'Mokokchung',
    note: 'Ao festival celebrating the completion of sowing season.',
    greetPrompt: 'Greet your Ao friends this Moatsü!',
  },
  {
    id: '2027-05-09',
    date: '2027-05-09',
    displayDate: '9 May 2027',
    month: 5,
    day: 9,
    title: "Mother's Day",
    category: 'Church',
    district: 'All Nagaland',
    note: 'Observed in churches and homes honoring mothers.',
    greetPrompt: "Send a warm Mother's Day blessing today!",
  },
  {
    id: '2027-06-15',
    date: '2027-06-15',
    displayDate: '15 Jun 2027',
    month: 6,
    day: 15,
    title: 'Half-Yearly School Exams',
    category: 'School / Market',
    district: 'All Nagaland',
    note: 'Typical mid-year examination window for schools and colleges.',
  },
  {
    id: '2027-06-20',
    date: '2027-06-20',
    displayDate: '20 Jun 2027',
    month: 6,
    day: 20,
    title: "Father's Day",
    category: 'Church',
    district: 'All Nagaland',
    note: 'Sunday service and family thanksgiving honoring fathers.',
    greetPrompt: "Send a warm Father's Day greeting today!",
  },
  {
    id: '2027-07-08',
    date: '2027-07-08',
    displayDate: '8 Jul 2027',
    month: 7,
    day: 8,
    title: 'Tuluni Festival',
    category: 'Tribal Festival',
    district: 'Zunheboto',
    note: 'Sumi mid-year festival of plenty, feasting, and brotherhood.',
    greetPrompt: 'Greet your Sumi friends this Tuluni!',
  },
  {
    id: '2027-08-01',
    date: '2027-08-01',
    displayDate: '1 Aug 2027',
    month: 8,
    day: 1,
    title: 'Tsüngremmong Festival',
    category: 'Tribal Festival',
    district: 'Mokokchung',
    note: 'Ao pre-harvest thanksgiving festival seeking blessings for crops.',
    greetPrompt: 'Greet your Ao friends on Tsüngremmong!',
  },
  {
    id: '2027-08-15',
    date: '2027-08-15',
    displayDate: '15 Aug 2027',
    month: 8,
    day: 15,
    title: 'Independence Day',
    category: 'State Holiday',
    district: 'All Nagaland',
    note: 'National celebration with flag hoisting and cultural events.',
    greetPrompt: 'Share warm Independence Day wishes.',
  },
  {
    id: '2027-09-07',
    date: '2027-09-07',
    displayDate: '7 Sep 2027',
    month: 9,
    day: 7,
    title: 'Metemneo Festival',
    category: 'Tribal Festival',
    district: 'Tuensang & Kiphire',
    note: 'Yimkhiung thanksgiving festival after millet harvest.',
    greetPrompt: 'Greet your Yimkhiung friends on Metemneo!',
  },
  {
    id: '2027-10-02',
    date: '2027-10-02',
    displayDate: '2 Oct 2027',
    month: 10,
    day: 2,
    title: 'Gandhi Jayanti',
    category: 'State Holiday',
    district: 'All Nagaland',
    note: 'National holiday observed statewide.',
  },
  {
    id: '2027-10-16',
    date: '2027-10-16',
    displayDate: '16 Oct 2027',
    month: 10,
    day: 16,
    title: 'Saturday Town Market Peak',
    category: 'School / Market',
    district: 'Kohima & Chümoukedima',
    note: 'Peak local bazaar day for fresh produce and winter garments.',
  },
  {
    id: '2027-11-01',
    date: '2027-11-01',
    displayDate: '1 Nov 2027',
    month: 11,
    day: 1,
    title: 'Tokhu Emong Festival',
    category: 'Tribal Festival',
    district: 'Wokha',
    note: 'Lotha harvest festival of reconciliation, forgiveness, and joy.',
    greetPrompt: 'Greet your Lotha friends this Tokhu Emong!',
  },
  {
    id: '2027-11-18',
    date: '2027-11-18',
    displayDate: '18 Nov 2027',
    month: 11,
    day: 18,
    title: 'Annual School Final Exams',
    category: 'School / Market',
    district: 'All Nagaland',
    note: 'Common year-end exam window ahead of December winter break.',
  },
  {
    id: '2027-12-01',
    date: '2027-12-01',
    displayDate: '1 Dec 2027',
    month: 12,
    day: 1,
    title: 'Nagaland Statehood Day',
    category: 'State Holiday',
    district: 'All Nagaland',
    note: '64th Statehood Day marking the founding of Nagaland.',
    greetPrompt: 'Celebrate Nagaland Statehood Day with a warm greeting!',
  },
  {
    id: '2027-12-01-hornbill',
    date: '2027-12-01',
    endDate: '2027-12-10',
    displayDate: '1–10 Dec 2027',
    month: 12,
    day: 1,
    title: 'Hornbill Festival',
    category: 'Tribal Festival',
    district: 'Kisama, Kohima',
    note: 'Festival of Festivals uniting all Naga tribes in song and craft.',
    greetPrompt: 'Share the joy of the Hornbill Festival!',
  },
  {
    id: '2027-12-23',
    date: '2027-12-23',
    endDate: '2027-12-31',
    displayDate: '23–31 Dec 2027',
    month: 12,
    day: 23,
    title: 'Christmas Break & Festivities',
    category: 'Church',
    district: 'All Nagaland',
    note: 'Statewide Christmas holiday week, carols, and family gatherings.',
  },
  {
    id: '2027-12-25',
    date: '2027-12-25',
    displayDate: '25 Dec 2027',
    month: 12,
    day: 25,
    title: 'Christmas Day',
    category: 'Church',
    district: 'All Nagaland',
    note: 'Joyful celebration of the birth of Christ across Nagaland.',
    greetPrompt: 'Today is Christmas — send warm wishes to loved ones!',
  },
];

/**
 * Checks today (and upcoming 48h) against 2027 calendar month+day
 * so the Festival Alert Banner works reliably in any year too.
 */
export function findUpcomingFestivalAlert(now = new Date()): NagalandCalendarEvent | null {
  const todayMonth = now.getMonth() + 1;
  const todayDay = now.getDate();

  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const in2Days = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const targets = [
    { m: todayMonth, d: todayDay, label: 'Today' },
    { m: tomorrow.getMonth() + 1, d: tomorrow.getDate(), label: 'Tomorrow' },
    { m: in2Days.getMonth() + 1, d: in2Days.getDate(), label: 'Soon' },
  ];

  for (const t of targets) {
    const match = NAGALAND_CALENDAR_2027.find(
      (ev) =>
        ev.month === t.m &&
        ev.day === t.d &&
        (ev.category === 'Tribal Festival' ||
          ev.category === 'Church' ||
          ev.category === 'State Holiday')
    );
    if (match) return match;
  }
  return null;
}
