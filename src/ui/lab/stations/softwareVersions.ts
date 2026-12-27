import { FIRST_YEAR } from '../../../design/years';

/** Selwick makes the system for everybody who does not make their own. Its first one is from 2007. */
export const versionOf = (year: number) => Math.round(year) - FIRST_YEAR + 1;

/** What each September brought: one thing people noticed. */
const NEWS: [title: string, about: string][] = [
  ['Real web pages', 'The whole page at once, and a finger to move it. Before this it was menus.'],
  ['A shop for apps', 'Anyone can write one now. Most of the first thousand are torches.'],
  ['Copy and paste', 'Two years late, and people cheered.'],
  ['Several apps at once', 'Music keeps playing. So does the battery meter, downwards.'],
  [
    'Messages without texts',
    'Free over the network, with a tick when it has been read. Rows followed.',
  ],
  ['Maps that talk', 'Turn left in two hundred metres. Paper maps go in the drawer.'],
  ['A flat new look', 'The leather and the shine are gone. Half the users want them back.'],
  ['Reads your pulse', 'Steps, sleep and heartbeat in one place, with a nudge at eleven at night.'],
  ['A battery saver', 'One switch for the last twenty per cent.'],
  ['Answer from the lock screen', 'Reply without opening anything. Fewer looks, more replies.'],
  ['Swipes instead of buttons', 'Up for home, down for news. The front no longer needs a button.'],
  ['Counts your hours', 'It says how long you looked at it today. Nobody likes the answer.'],
  ['A dark side', 'Black behind everything. Easy on eyes, and on an OLED battery.'],
  ['Asks before it tells', 'An app has to say what it wants to know about you. Many go quiet.'],
  ['Work and home apart', 'Two sets of apps on one phone, and one of them sleeps at weekends.'],
  [
    'A lock screen of your own',
    'Pick the clock, the colours and what it shows before you open it.',
  ],
  ['Calls you can read', 'It writes down what a caller says while the phone still rings.'],
  ['Sums up long messages', 'Twelve paragraphs become two lines, worked out on the phone itself.'],
  ['Speaks forty languages', 'Two people, one call, and each hears their own.'],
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

/** Years of support people are used to, for a line under the dial. */
export const usualPromise = (usual: number) =>
  usual < 1.5
    ? 'one year'
    : `${['two', 'three', 'four'][Math.min(2, Math.round(usual) - 2)]} years`;
