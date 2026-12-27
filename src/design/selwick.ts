import { catalog } from './catalog';
import type { Chip } from './catalog/types';
import { FIRST_YEAR } from './years';

/** The system every phone runs, from a maker who sells it to everybody. One version each year. */
export const versionOf = (year: number) => Math.round(year) - FIRST_YEAR + 1;

/**
 * How its lock screen has looked, and from which year. Selwick made paper diaries before it
 * made systems, and one thing has never changed: a ribbon hangs from the top as in a diary,
 * longer as the day goes on. The time stands at its end, and pulling it opens the phone.
 * The 3D phone paints them (`three/phone/fronts/`) and the Software desk tells about them.
 */
export const looks = [
  {
    id: 'cloth',
    from: 2007,
    name: 'Cloth',
    about: 'The cover of an exercise book: a cloth spine, a paper label and a ribbon to pull.',
  },
  {
    id: 'satin',
    from: 2010,
    name: 'Satin',
    about: 'Shine, shadow and stitches, with a page of the diary below. Nobody asked for stitches.',
  },
  {
    id: 'tape',
    from: 2012,
    name: 'Tape',
    about: 'Shine is out. One flat band with the date on it, in a colour seen across a room.',
  },
  {
    id: 'margin',
    from: 2015,
    name: 'Margin',
    about:
      'The ribbon is a thread, and the hours stand beside it. An empty afternoon looks lovely.',
  },
  {
    id: 'slips',
    from: 2019,
    name: 'Slips',
    about: 'Messages are slips of paper, tucked under the ribbon until somebody reads them.',
  },
  {
    id: 'loom',
    from: 2023,
    name: 'Loom',
    about: 'Figures as wide as the screen, and silk threaded through the nought.',
  },
] as const;
export type Look = (typeof looks)[number];
export const lookIn = (year: number): Look => looks.findLast((l) => l.from <= year) ?? looks[0];

/** The least memory and storage a version runs on at all, in gigabytes, from each year on. */
const LEAST: readonly [year: number, ram: number, storage: number][] = [
  [2007, 0.125, 0.5],
  [2010, 0.25, 2],
  [2012, 0.5, 2],
  [2014, 1, 4],
  [2018, 2, 8],
  [2020, 3, 16],
  [2023, 4, 32],
];
export function leastFor(year: number): { ram: number; storage: number } {
  const [, ram, storage] = LEAST.findLast(([from]) => from <= year) ?? LEAST[0]!;
  return { ram, storage };
}

/** The cheapest chip on sale that can use this much memory. */
export const chipFor = (ram: number, year: number): Chip =>
  catalog.chips
    .filter((c) => c.year <= year && c.maxRam >= ram)
    .reduce((low, c) => (c.cost < low.cost ? c : low));

/** How long a promise of new versions anyone would believe: longer as phones last longer. */
export const mostSupport = (year: number) => (year < 2021 ? 4 : year < 2023 ? 5 : 7);
