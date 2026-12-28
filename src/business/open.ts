import { LAST_YEAR, FIRST_YEAR } from '../design/years';
import { priceOf } from './level';
import { newSeed } from './luck';
import { book } from './money';
import { within } from './rounding';
import type { Business } from './types';

/** A company on its first morning, 1 January of the year it chose. */
export function opened(year: number, seed = newSeed()): Business {
  const from = within(Math.round(year), FIRST_YEAR, LAST_YEAR);
  const empty = { opened: from, day: 0, money: { cash: 0, latest: [], periods: [] } };
  return {
    ...empty,
    seed,
    speed: 1,
    money: book(empty, { opening: priceOf('start', from) }),
    fans: 0,
    lastScore: null,
    project: null,
    products: [],
    showing: [],
  };
}
