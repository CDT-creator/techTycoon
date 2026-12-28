import { ON_SALE } from '../../design/market';
import { type Rival, rivals } from '../../design/presets';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { fitFor } from './sheet/people';

const kept = new Map<string, Rival[]>();

/**
 * The two phones on sale that the same people would take instead, the better match first. They
 * hang on the year and the buyers alone, so they stand still while a dial moves.
 */
export function rivalsFor({ aim, year }: Pick<PhoneDesign, 'aim' | 'year'>): Rival[] {
  const key = `${aim} ${year}`;
  const pair = kept.get(key) ?? twoFor(aim, year);
  kept.set(key, pair);
  return pair;
}

const twoFor = (aim: BuyerId, year: number) =>
  rivals
    .filter(({ design }) => design.year <= year && design.year >= year - ON_SALE)
    // Seen in this year: what was new when it came out is ordinary by now.
    .map((rival) => ({ rival, fit: fitFor({ ...rival.design, year }, aim).exact }))
    .toSorted((a, b) => b.fit - a.fit)
    .slice(0, 2)
    .map(({ rival }) => rival);
