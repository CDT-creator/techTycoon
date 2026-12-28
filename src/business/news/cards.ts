import { type Day, dayNumber, isOut, type Shelves } from '../../design/days';
import { type Arrival, arrivalsIn } from './arrivals';
import { kindBy } from './kinds';

/** A quiet card for the list in the garage: what came in the last days. */
export interface Card {
  year: number;
  /** The day it is told, which is the day the last of them came. */
  on: Day;
  /** The greatest news first. */
  arrivals: Arrival[];
}

/** Things that come within this many days are told together. */
const FEW = 9;
/** Nobody wants the post more often than this. */
const A_MONTH = 2;

const byStir = (a: Arrival, b: Arrival) => kindBy(b.kind).stir - kindBy(a.kind).stir;
const dayOf = ({ year, on }: Arrival) => Date.parse(`${year}-${on}`) / 86_400_000;
/** Days from the first of some arrivals to the last. */
const span = (heap: Arrival[]) => dayOf(heap.at(-1)!) - dayOf(heap[0]!);

/** Puts the arrivals of a month together: those of a few days, and then the nearest until two heaps are left. */
function sorted(month: Arrival[]): Arrival[][] {
  let heaps = month.map((a) => [a]);
  while (heaps.length > 1) {
    const pairs = heaps.slice(1).map((heap, i) => [...heaps[i]!, ...heap]);
    const at = pairs.reduce((best, pair, i) => (span(pair) < span(pairs[best]!) ? i : best), 0);
    if (heaps.length <= A_MONTH && span(pairs[at]!) > FEW) break;
    heaps = heaps.toSpliced(at, 2, pairs[at]!);
  }
  return heaps;
}

const years = new Map<number, Card[]>();
/**
 * The cards of a year. They hang on the calendar alone, so a day that is lived again after a reload
 * tells the same card, and no other day does.
 */
export function cardsIn(year: number): Card[] {
  const known = years.get(year);
  if (known) return known;
  const quiet = arrivalsIn(year).filter((a) => !a.headline);
  const months = [...new Set(quiet.map(({ on }) => on.slice(0, 2)))];
  const cards = months
    .flatMap((month) => sorted(quiet.filter(({ on }) => on.startsWith(month))))
    .map((heap): Card => ({ year, on: heap.at(-1)!.on, arrivals: heap.toSorted(byStir) }));
  years.set(year, cards);
  return cards;
}

/** The cards that have been told this year up to today, the latest first. */
export const cardsSoFar = (shelves: Shelves): Card[] =>
  cardsIn(shelves.year)
    .filter((c) => isOut(c, shelves))
    .toSorted((a, b) => dayNumber(b) - dayNumber(a));

/** What a day has to tell: the real firsts, each with a page of its own, and at most one card. */
export function newsOn({ year, day }: Shelves): { firsts: Arrival[]; card: Card | undefined } {
  return {
    firsts: arrivalsIn(year).filter((a) => a.headline && a.on === day),
    card: cardsIn(year).find((c) => c.on === day),
  };
}
