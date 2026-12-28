import type { PriceAnswer, Range } from '../../../business';

/** What one price would bring, as the picture over the dial needs it. */
export interface Spot {
  price: number;
  phones: Range;
  profit: Range;
}
/** Every price on the dial at a glance: a hill of profit with one highest place. */
export interface Hill {
  min: number;
  max: number;
  /** From the cheapest to the dearest. */
  spots: Spot[];
  /** The price with the most profit, to the dollar. It may still be a loss. */
  best: Spot;
}

/** Enough places for a smooth line. */
const PLACES = 60;

const spotOf = ({ price, phones, profit }: PriceAnswer): Spot => ({ price, phones, profit });
const better = (a: Spot, b: Spot) => (b.profit.middle > a.profit.middle ? b : a);

/** Asks for enough prices to draw the whole dial. Once for a phone and a group: a held dial only moves over it. */
export function hillOf(
  answer: (price: number) => PriceAnswer,
  { min, max }: { min: number; max: number },
): Hill {
  const step = (max - min) / PLACES;
  // Shops write prices in whole dollars, so no other one can be the best.
  const spots = Array.from({ length: PLACES + 1 }, (_, i) =>
    spotOf(answer(Math.round(min + i * step))),
  );
  const near = spots.reduce(better).price;
  // Every whole dollar round the highest of them.
  const [from, to] = [Math.max(min, near - step), Math.min(max, near + step)];
  let best = spotOf(answer(Math.ceil(from)));
  for (let price = Math.ceil(from) + 1; price <= to; price++)
    best = better(best, spotOf(answer(price)));
  return { min, max, spots, best };
}

/** The money that lies at the lower and the upper edge of the picture. */
export interface Sky {
  low: number;
  high: number;
}
/** A deep hole at the cheap end may not press the hill flat, so it runs out of the picture. */
const DEEPEST = 0.5;
/** Room above the highest place, for its flag. */
const ABOVE = 1.16;

export function skyOver({ spots, best }: Hill): Sky {
  const least = Math.min(0, ...spots.map((s) => s.profit.low));
  const most = Math.max(...spots.map((s) => s.profit.high), best.profit.high);
  // Where every price loses money, the line of no profit is the upper edge.
  if (most <= 0) return { low: least, high: -least * 0.12 };
  return { low: Math.max(least, -DEEPEST * most), high: most * ABOVE };
}

/**
 * Where the names of things on a ruler can stand, as shares of its width, when they need `room`
 * each: as near as can be to where the things are, in their order, and never over each other.
 */
export function spread(places: readonly number[], room: number): number[] {
  const order = places.map((at, i) => ({ at, i })).toSorted((a, b) => a.at - b.at);
  const half = room / 2;
  const put = order.map(({ at }) => Math.min(1 - half, Math.max(half, at)));
  for (let i = 1; i < put.length; i++) {
    const lack = room - (put[i]! - put[i - 1]!);
    if (lack <= 0) continue;
    put[i - 1] = Math.max(half + room * (i - 1), put[i - 1]! - lack / 2);
    put[i] = put[i - 1]! + room;
  }
  // Pushed out at the right, they move back together.
  for (let i = put.length - 1, end = 1 - half; i >= 0; i--, end -= room)
    put[i] = Math.min(put[i]!, end);
  const out = [...places];
  order.forEach(({ i }, n) => (out[i] = put[n]!));
  return out;
}
