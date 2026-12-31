import { addSums, totalOf } from '../money';
import type { Cents, Product, Range, Reorder } from '../types';
import {
  eachOf,
  type Ending,
  LONG_FROM,
  sellWeek,
  shareOf,
  soldBy,
  wantedIn,
  weeksFor,
} from './week';

/**
 * A sale week by week, the weeks behind it and those to come. Once a phone is in the shops its
 * curve is known: every week sells 85% of the one before. What the player still decides is how many
 * phones there are to sell, and until when.
 */
export interface SaleWeek {
  /** Counted from 1, and the day it ends on, counted from the opening of the company. */
  week: number;
  ends: number;
  /** Whether it is over. The rest is what the curve says. */
  over: boolean;
  /** Phones people wanted, those they got, and what was left in the warehouse afterwards. */
  wanted: number;
  sold: number;
  stock: number;
  /** Phones of a second order that came in during the week. */
  came: number;
  /** What the forecast of the order said about this week. */
  forecast: Range;
}

/** How a sale ends from here, with an order that is on its way counted from the day it arrives. */
export interface Ahead extends Ending {
  weeks: Pick<SaleWeek, 'week' | 'wanted' | 'sold' | 'stock' | 'came'>[];
  /** Money in less every cost, with everything that was paid so far. */
  profit: Cents;
}
export function aheadOf(product: Product, coming: Reorder | null = product.coming): Ahead {
  let { tally } = product;
  let sums = product.sums;
  const weeks: Ahead['weeks'] = [];
  let waits = coming;
  const last = product.closed === null ? weeksFor(product.score) : tally.weeks.length;
  for (let week = tally.weeks.length + 1; week <= last; week++) {
    const came = waits && waits.arrives <= endOf(product, week) ? waits.units : 0;
    if (came) waits = null;
    const next = sellWeek(product, { ...tally, stock: tally.stock + came });
    tally = next.tally;
    sums = addSums(sums, next.sums);
    const sold = tally.weeks.at(-1)!;
    weeks.push({ week, wanted: wantedIn(week, product), sold, stock: tally.stock, came });
  }
  const left = tally.stock + (waits?.units ?? 0);
  const clearance = left * eachOf(product).cleared;
  const profit = totalOf(sums) + clearance;
  return {
    weeks,
    sold: soldBy(tally),
    left,
    missed: tally.missed,
    fans: tally.fans,
    earned: profit - totalOf(product.sums),
    profit,
  };
}
const endOf = ({ launched }: Product, week: number) => launched + 7 * week;

/** Every week on the shelf, from the first to the last. A sale that was cut short keeps its empty weeks. */
export function weeksOf(product: Product): SaleWeek[] {
  const { tally, order, came = [] } = product;
  const forecast = weeklyForecast(product);
  let stock = order.units;
  const past = tally.weeks.map((sold, i) => {
    const week = i + 1;
    const [from, ends] = [endOf(product, week - 1), endOf(product, week)];
    const units = came
      .filter(({ arrives }) => arrives <= ends && (arrives > from || !i))
      .reduce((sum, r) => sum + r.units, 0);
    stock += units - sold;
    return { week, wanted: wantedIn(week, product), sold, stock, came: units, over: true };
  });
  const ahead = aheadOf(product).weeks.map((w) => ({ ...w, over: false }));
  const known = [...past, ...ahead];
  const none = { wanted: 0, sold: 0, stock: 0, came: 0, over: false };
  return Array.from({ length: weeksFor(product.score) }, (_, i) => ({
    ...none,
    week: i + 1,
    ...known[i],
    ends: endOf(product, i + 1),
    forecast: forecast(i + 1),
  }));
}

/**
 * The forecast of the order, spread over the weeks by the same curve. A good phone has eight weeks more, and
 * its forecast counts them in, so they have to come off before a week takes its share. Where only one end of
 * the forecast is that good the band is drawn a little too wide, and what really happens still lies in it.
 */
function weeklyForecast({ order: { phones, score }, pace = [] }: Product) {
  const { low, middle, high } = phones;
  const weeks = weeksFor(score.middle >= LONG_FROM ? LONG_FROM : 0);
  // The new phones of rivals were in the forecast, so they are in its weeks as well.
  const part = (week: number) => shareOf(week) * (pace[week - 1] ?? 1);
  let life = 0;
  for (let week = 1; week <= weeks; week++) life += part(week);
  return (week: number): Range => {
    const share = part(week) / life;
    return { low: low * share, middle: middle * share, high: high * share };
  };
}

/** The phones that were paid for and not sold yet, those on their way included. */
export interface Tied {
  phones: number;
  /** What they cost to make. The oldest are sold first, so the dearer ones of a second order stay. */
  cost: Cents;
  /** What they would bring if they were sold off today. */
  cleared: Cents;
}
export function tiedIn(product: Product): Tied {
  const { tally, coming, order, made, closed } = product;
  if (closed !== null) return { phones: 0, cost: 0, cleared: 0 };
  const each = eachOf(product);
  const phones = tally.stock + (coming?.units ?? 0);
  const dear = Math.min(phones, made + (coming?.units ?? 0) - order.units);
  return {
    phones,
    cost: dear * each.reordered + (phones - dear) * product.unitCost,
    cleared: phones * each.cleared,
  };
}
