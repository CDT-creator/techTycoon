import { type Day, FIRST_DAY, type Shelves } from './days';
import { rivals } from './presets';
import type { Rival } from './ready/makers';

/** Years that the phone of another maker stays in the shops, from the day it came. */
const STAYS = 3;

/**
 * Whether a phone that came on its day is still in the shops. Seen without a day, a year has the
 * phones that came in it and in the two before.
 */
export function isOnSale(came: { year: number; day?: Day }, { year, day }: Shelves): boolean {
  const age = year - came.year;
  if (!day) return age >= 0 && age < STAYS;
  const from = came.day ?? FIRST_DAY;
  if (age === 0) return day >= from;
  return age > 0 && (age < STAYS || (age === STAYS && day < from));
}

/** The phones of other makers that can be bought on a day, or in a year. */
export const rivalsOn = (shelves: Shelves): Rival[] =>
  rivals.filter(({ design }) => isOnSale(design, shelves));
