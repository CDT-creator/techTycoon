import type { Shelves } from './days';
import { autumnOf, versionOf } from './selwick';

/** What each September brought: one thing people noticed. */
const NEWS: [title: string, about: string][] = [
  ['Real web pages', 'The whole page at once, and a finger to move it. Before this it was menus.'],
  ['Several apps at once', 'Music keeps playing. So does the battery meter, downwards.'],
  ['Maps that talk', 'Turn left in two hundred metres. Paper maps go in the drawer.'],
  ['A shop for apps', 'Anyone can write one now. Most of the first thousand are torches.'],
  ['Copies ten things', 'Not just the last one. It also keeps the sentence you thought better of.'],
  [
    'A drawer of tools',
    'Torch, timer and shopping list, one pull from the lower edge. The torch shops close.',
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
  /** It came in the autumn of this year. */
  year: number;
  title: string;
  about: string;
}
/** The version that a phone runs, or that a whole year ends with. */
export function versionIn(shelves: Shelves): Version {
  const number = versionOf(shelves);
  const [title, about] = NEWS[number - 1] ?? NEWS.at(-1)!;
  return { number, year: autumnOf(shelves), title, about };
}
