import type { Product } from '../types';
import { type Ahead, aheadOf, type SaleWeek, weeksOf } from './ahead';
import { sellWeek } from './week';

/**
 * The first week of a phone, told on the evening of its launch. By then it is settled: no order reaches the
 * shops within seven days, so the garage will count the same phones a week later. One thing can still change
 * it, and then `doubted` says so: a reviewer who found the box out, and the answer the maker has to give.
 */
export interface FirstWeek {
  /** What is wanted and sold, beside what the forecast of the order made of this week. */
  week: SaleWeek;
  /** Fans won in it, or lost when it is below zero. */
  fans: number;
  /** How the whole sale ends if nothing more is ordered. */
  ahead: Ahead;
  /** The week in which the last phone goes, while people still ask for it. Null when there are enough. */
  emptyIn: number | null;
  /** Something on the box was found out on launch day, and nobody has answered for it yet. */
  doubted: boolean;
}
export function firstWeekOf(product: Product): FirstWeek {
  const ahead = aheadOf(product);
  const short = ahead.weeks.find(({ sold, wanted }) => sold < wanted);
  return {
    week: weeksOf(product)[0]!,
    fans: sellWeek(product, { ...product.tally, weeks: [] }).tally.fans,
    ahead,
    emptyIn: short?.week ?? null,
    doubted: product.claims?.doubted?.reply === null,
  };
}
