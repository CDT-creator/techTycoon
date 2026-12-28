import { catalog, pick, pricedIn } from '../../../design/catalog';
import type { Chip } from '../../../design/catalog/types';
import type { Shelves } from '../../../design/days';
import { gigabytes } from '../../../design/engineering';
import type { Band } from '../../../design/market';
import { leastFor } from '../../../design/selwick';
import type { PhoneDesign } from '../../../design/types';
import { offered } from './offers';

type Inside = PhoneDesign['inside'];

export type Klass = NonNullable<Chip['tier']>;
/** The same three words the dials use. */
export const KLASSES: { id: Klass; label: string }[] = [
  { id: 'budget', label: 'Entry' },
  { id: 'mid', label: 'Middle' },
  { id: 'flagship', label: 'Top' },
];

/** Six makers, six answers to one question: what a buyer will do without. */
export const MAKERS: Record<string, string> = {
  Shorewell: 'The lowest price going, and no speed to speak of.',
  Eastmere: 'Sips power. Skimps on graphics to do it.',
  Quillon: 'Balance at a fair price, no strong point.',
  Tolvane: 'More cores than anyone, and the heat to match.',
  Lucerna: 'Graphics first, then the price and the heat.',
  Halden: 'Fast, cool cores. Dear, and hard to get.',
};

/** Chips this many years old still turn up in new phones. */
const RECENT = 4;

export interface ShelfFilter {
  shelves: Shelves;
  klass: Klass | null;
  maker: string | null;
  /** The chip in use, which is never put away for being old. */
  chosen: string;
}

/** The chips on offer, cheapest first, with the old ones set aside. */
export function chipShelf({ shelves, klass, maker, chosen }: ShelfFilter) {
  const { year } = shelves;
  const made = offered(pricedIn(catalog.chips, year), shelves, chosen)
    .filter((c) => (!klass || c.tier === klass) && (!maker || c.maker === maker))
    .toSorted((a, b) => a.cost - b.cost);
  const current = made.filter((c) => c.year > year - RECENT || c.id === chosen);
  return { current, older: made.filter((c) => !current.includes(c)) };
}

/**
 * What an amount of memory or storage is worth in its year. The same four gigabytes
 * are the most there is in one year and the least that will do in another.
 */
export function standingOf(value: number, { entry, middle, top }: Band, year: number): string {
  if (value > top) return `More than the dearest phones of ${year} have.`;
  if (value === top && top > middle) return `As much as the dearest phones of ${year} have.`;
  if (value >= middle) return `Enough for an ordinary phone of ${year}.`;
  if (value >= entry) return `Enough for a cheap phone of ${year}.`;
  return `Less than even the cheapest phones of ${year} have.`;
}
/** Another chip. Memory it cannot use comes out again. */
export const withChip =
  (chip: Chip) =>
  (d: PhoneDesign): PhoneDesign => ({
    ...d,
    inside: { ...d.inside, chip: chip.id, ram: Math.min(d.inside.ram, chip.maxRam) },
  });

/** Says so when a chip would make the memory smaller. */
export function memoryLost({ ram }: Pick<Inside, 'ram'>, chip: Chip): string | undefined {
  return ram > chip.maxRam
    ? `It can use ${gigabytes(chip.maxRam)} of memory at most, so ${gigabytes(ram)} becomes ${gigabytes(chip.maxRam)}.`
    : undefined;
}

/** Whole degrees, rounded the way the figures beside the phone are. */
export const degrees = (skin: number) => `${Math.round(Math.round(skin * 10) / 10)}\u00a0°C`;

/** Megabytes for each thing people keep on a phone. Photos and films grow with the years. */
const SONG = 4;
const photoOf = (megapixels: number) => 0.3 + megapixels * 0.28;
const filmOf = (year: number) => (year < 2012 ? 1600 : 4000);
const roundly = (n: number) => {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1);
  return Math.floor(n / step) * step;
};

/** What fits on this phone: photos from its own main camera, or songs, or films. */
export function whatFits(design: PhoneDesign) {
  const { year, inside, camera } = design;
  // The system fills half of the least it runs on.
  const free = Math.max(0, inside.storage - leastFor(design).storage / 2) * 1000;
  const { megapixels } = pick(catalog.lenses, camera.lenses[0] ?? '');
  return {
    photos: roundly(free / photoOf(megapixels)),
    songs: roundly(free / SONG),
    films: roundly(free / filmOf(year)),
  };
}
