import { yearToday } from '../calendar';
import { LEAST_REORDER, mayReorder, REORDER_DAYS } from '../decide';
import { promised, spendable } from '../money';
import type { Business, Cents, Product } from '../types';
import { type Ahead, aheadOf } from './ahead';
import { eachOf } from './week';

/** What a second order of some size would do, before the money goes. */
export interface ReorderAnswer {
  units: number;
  each: Cents;
  cost: Cents;
  /** The day it arrives, and the first week that can sell it. */
  arrives: number;
  week: number;
  /** How the sale ends with it. */
  end: Ahead;
  /** What it adds to the profit. Below zero where the curve is too low for it. */
  gain: Cents;
  /** Why it cannot be signed, or null. */
  refused: string | null;
}
export interface ReorderPlan {
  /** Phones people will want and not find if nothing more is ordered. */
  short: number;
  /** The fewest there can be in it, and as many as the money allows or anybody could want. */
  least: number;
  most: number;
  /** The order that suits the curve, in round hundreds. */
  suits: number;
  /** How it ends without one. */
  without: Ahead;
  at(units: number): ReorderAnswer;
}
const STEP = 100;

/** Everything about a second order for a phone on sale. Null when there is no time for one. */
export function reorderPlan(product: Product, business: Business): ReorderPlan | null {
  if (mayReorder(product, business.day)) return null;
  const { reordered } = eachOf(product);
  const purse = spendable(business, yearToday(business));
  const kept = promised(business);
  const without = aheadOf(product);
  const arrives = business.day + REORDER_DAYS;
  const endWith = (units: number) => aheadOf(product, { units, arrives });
  // With more than anybody could want, whatever is sold beyond today's phones was missing.
  const short = endWith(2 * product.demand).sold - without.sold;
  const suits = Math.max(LEAST_REORDER, Math.round(short / STEP) * STEP);
  const afford = Math.floor(purse / reordered / STEP) * STEP;
  return {
    short,
    least: LEAST_REORDER,
    most: Math.max(LEAST_REORDER, Math.min(afford, 2 * suits)),
    suits,
    without,
    at(units) {
      const cost = units * reordered;
      const end = endWith(units);
      const profit = end.profit - cost;
      return {
        units,
        each: reordered,
        cost,
        arrives,
        week: Math.ceil((arrives - product.launched) / 7),
        end: { ...end, profit },
        gain: profit - without.profit,
        refused:
          cost <= purse
            ? null
            : kept && cost <= purse + kept
              ? 'The rest of the money is promised to the campaign of your next phone.'
              : 'Neither the company nor the bank has that much.',
      };
    },
  };
}
