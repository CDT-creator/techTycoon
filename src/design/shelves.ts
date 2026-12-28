import { catalog, choices } from './catalog';
import { type Arriving, type Day, FIRST_DAY } from './days';
import { versionDay } from './selwick';

/** A part as it lies on the shelf, whatever kind it is. */
export type Part = Arriving & { key: string };
const isPart = (item: object): item is Part => 'key' in item;

/** Everything that can be put into a phone or its box, by its key. */
export const parts: ReadonlyMap<string, Part> = new Map(
  [...Object.values(catalog), ...Object.values(choices)]
    .flatMap((list): readonly object[] => list)
    .filter(isPart)
    .map((part) => [part.key, part]),
);

const changes = new Map<number, Day[]>();
/** The days of a year on which there is something new to build with, a new Selwick included. */
function changesIn(year: number): Day[] {
  const days =
    changes.get(year) ??
    [...parts.values()]
      .filter((p) => p.year === year)
      .map(({ on = FIRST_DAY }) => on)
      .concat(FIRST_DAY, versionDay(year))
      .toSorted();
  changes.set(year, days);
  return days;
}

/**
 * The last day until then on which there was something new to build with. From one such day to the
 * next all shelves are alike, so what is worked out for one of them holds for the others.
 */
export const lastChange = (year: number, day: Day): Day =>
  changesIn(year).findLast((d) => d <= day) ?? FIRST_DAY;
