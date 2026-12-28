import { marketOf } from '../../design/buyers';
import { fitFor } from '../../design/suits';
import { klasses, template } from '../../design/templates';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { figuresOf } from '../../design/worked';
import { onLine } from '../rounding';

/** The Fit that is worth the low end, the middle and the high end of what a group usually pays. */
const ORDINARY = { low: 1.6, middle: 2.4, high: 3.2 };
/** However little it suits them, a working phone is worth this share of their low end. */
const LEAST = 0.6;

/** What a group pays for a Fit in a year, in whole dollars. */
export function groupPrice(group: BuyerId, year: number, fit: number): number {
  const [low, high] = marketOf(group, year).price;
  const price = onLine(fit, [
    [ORDINARY.low, low],
    [ORDINARY.middle, (low + high) / 2],
    [ORDINARY.high, high],
  ]);
  return Math.round(Math.max(LEAST * low, price));
}

/** The most anybody asks for a phone, as a multiple of what it costs to make. */
const DEAREST = 2.3;
const aisles = new Map<number, [quality: number, price: number][]>();

/** What the three classes of phone in the shops of a year sell for at most, by how good they are. */
function aislesOf(year: number) {
  const prices =
    aisles.get(year) ??
    klasses.map((klass): [number, number] => {
      const { overall, cost } = figuresOf(template(year, klass));
      return [overall.value, cost.total * DEAREST];
    });
  aisles.set(year, prices);
  return prices;
}

/**
 * What a phone this good sells for in the next aisle, whoever buys it. Without this, a plain $120
 * phone that happens to suit an office could be sold to it for $400, while the shop next door
 * sells one just as good for $250. It follows from how good the phone is, never from what it
 * cost, so there is nothing to gain by putting dear things in it.
 */
export function aislePrice(quality: number, year: number): number {
  const prices = aislesOf(year);
  return Math.round(Math.max(LEAST * prices[0]![1], onLine(quality, prices)));
}

export interface Fair {
  /** The fair price, in whole dollars. */
  price: number;
  fit: number;
  /** What the group would pay for such a Fit. */
  worth: number;
  /** What phones as good as this one sell for, whoever buys them. */
  aisle: number;
  /** Which of the two decides. The lower one always does. */
  by: 'group' | 'aisle';
}

/** The fair price of a phone for a group: what rivals charge the same people for the same. */
export function fairFor(design: PhoneDesign, group: BuyerId): Fair {
  const fit = fitFor(design, group).value;
  const worth = groupPrice(group, design.year, fit);
  const aisle = aislePrice(figuresOf(design).overall.value, design.year);
  return {
    price: Math.min(worth, aisle),
    fit,
    worth,
    aisle,
    by: aisle < worth ? 'aisle' : 'group',
  };
}
