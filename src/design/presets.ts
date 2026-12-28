import { byArrival } from './days';
import type { Rival } from './ready/makers';
import { rivalsNow } from './ready/rivalsNow';
import { rivalsThen } from './ready/rivalsThen';

export type { Rival } from './ready/makers';
export { starters } from './ready/starters';

const cameOn = ({ design: { year, day } }: Rival) => ({ year, on: day });
/**
 * Phones from other companies, to measure yours against, in the order in which they came out. Each
 * company keeps to its own style and its own season, and phones of two of them are always on sale.
 */
export const rivals = [...rivalsThen, ...rivalsNow].toSorted((a, b) =>
  byArrival(cameOn(a), cameOn(b)),
);
