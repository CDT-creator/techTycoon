import { versionOf } from '../../../design/selwick';

/** What each September brought: one thing people noticed. */
const NEWS: [title: string, about: string][] = [
  ['Real web pages', 'The whole page at once, and a finger to move it. Before this it was menus.'],
  ['Several apps at once', 'Music keeps playing. So does the battery meter, downwards.'],
  ['Maps that talk', 'Turn left in two hundred metres. Paper maps go in the drawer.'],
  ['A shop for apps', 'Anyone can write one now. Most of the first thousand are torches.'],
  ['Copies ten things', 'Not just the last one. It also keeps the sentence you thought better of.'],
  [
    'A drawer of tools',
    'Torch, timer and shopping list on the lock screen. The torch shops close.',
  ],
  ['A guest mode', 'Hand it to a child, and they get a clock, a game and none of your letters.'],
  ['A dark side', 'Black behind everything. Easy on eyes, and on an OLED battery.'],
  [
    'One search for everything',
    'Apps, people and that photograph of the boiler. One box finds it.',
  ],
  ['A log of the day', 'What every app did today, and at what hour. Several had been busy.'],
  ['Paper mode', 'Grey, still and quiet, for reading. The battery likes books as well.'],
  ['Asks before it tells', 'An app has to say what it wants to know about you. Many go quiet.'],
  ['Shrinks for old phones', 'The same system in half the memory. Old phones keep their jobs.'],
  ['Work and home apart', 'Two sets of apps on one phone, and one of them sleeps at weekends.'],
  ['A loan mode', 'Lend it for an evening. At midnight it locks itself and asks to go home.'],
  ['Calls you can read', 'It writes down what a caller says while the phone still rings.'],
  ['Speaks forty languages', 'Two people, one call, and each hears their own.'],
  ['Mends itself', 'An app that falls over gets up where it was. Its maker gets a stern note.'],
  ['Sums up long messages', 'Twelve paragraphs become two lines, worked out on the phone itself.'],
  ['Does errands', 'Book it, pay it, put it in the calendar. It asks before it spends.'],
];
export interface Version {
  number: number;
  /** The year it is the current one. */
  year: number;
  title: string;
  about: string;
}
export function versionIn(year: number): Version {
  const number = versionOf(year);
  const [title, about] = NEWS[number - 1] ?? NEWS.at(-1)!;
  return { number, year, title, about };
}
/** Whether the list of news reaches a year. */
export const isWritten = (year: number) => versionOf(year) <= NEWS.length;

/** The four looks the system has had, and the year each one began. */
export const looks = [
  { from: 2007, name: 'Glass', about: 'Shine on everything, and a slider to open it.' },
  { from: 2013, name: 'Flat', about: 'Thin figures and a great deal of space.' },
  { from: 2017, name: 'Cards', about: 'Messages arrive on cards, over a firm clock.' },
  { from: 2020, name: 'Bold', about: 'A heavy clock, small tools and two shortcuts.' },
] as const;
export const lookOf = (year: number) => looks.findLastIndex((l) => l.from <= year);

/** App makers support the current version and the two before it. */
export const APPS_REACH_BACK = 2;

/** Dollars a month to keep one phone in use supported, and the share of owners who leave each month. */
const UPKEEP = 0.1;
const LEAVE = 0.03;
/** Days one engineer needs to fit a new version to one phone. */
export const DAYS = { least: 15, most: 30 };

/** What a promise costs after the launch, for so many phones sold at once. */
export function upkeepOf(years: number, sold: number): number {
  let dollars = 0;
  for (let month = 1; month <= years * 12; month++) dollars += sold * (1 - LEAVE) ** month * UPKEEP;
  return dollars;
}
/** Share of the owners who still use a phone after some years. */
export const stillInUse = (years: number) => (1 - LEAVE) ** (years * 12);

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
/** Years of support people are used to, for a line under the dial. */
export function usualPromise(usual: number): string {
  const years = Math.min(WORDS.length, Math.max(1, Math.round(usual)));
  return `${WORDS[years - 1]} year${years > 1 ? 's' : ''}`;
}
