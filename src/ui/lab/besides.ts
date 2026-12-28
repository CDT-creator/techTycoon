import type { Shelves } from '../../design/days';
import type { Rival } from '../../design/presets';
import { rivalsOn } from '../../design/shops';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { fitFor } from './sheet/people';

const kept = new Map<string, Rival[]>();

/**
 * The two phones on sale that the same people would take instead, the better match first. They
 * hang on the day and the buyers alone, so they stand still while a dial moves.
 */
export function rivalsFor({ aim, year, day }: Pick<PhoneDesign, 'aim' | 'year' | 'day'>): Rival[] {
  const key = `${aim} ${year} ${day ?? ''}`;
  const pair = kept.get(key) ?? twoFor(aim, { year, day });
  kept.set(key, pair);
  return pair;
}

const twoFor = (aim: BuyerId, shelves: Shelves) =>
  rivalsOn(shelves)
    // Seen in this year: what was new when it came out is ordinary by now.
    .map((rival) => ({ rival, fit: fitFor({ ...rival.design, year: shelves.year }, aim).exact }))
    .toSorted((a, b) => b.fit - a.fit)
    .slice(0, 2)
    .map(({ rival }) => rival);
