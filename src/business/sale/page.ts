import { totalOf } from '../money';
import type { Cents, PaymentKind, Product } from '../types';
import { whole } from '../rounding';
import { eachOf, type Ending, newTally, playOut, soldBy, STORAGE, weeksFor } from './week';

/** One line of a phone's own page. */
export interface PageLine {
  kind: PaymentKind;
  /** "Received from sales". */
  name: string;
  /** How many of what, for "12,480 × $192.00". Missing where the amount is one bill. */
  count?: number;
  each?: Cents;
  amount: Cents;
}
export interface ProductPage {
  /** Every cent that came in or went out for this phone. They add up to `profit`. */
  lines: PageLine[];
  profit: Cents;
  sold: number;
  made: number;
  /** Pay and rent belong to the company, and the page says so. */
  note: string;
}

const NAMES: Partial<Record<PaymentKind, string>> = {
  sales: 'Received from sales',
  clearance: 'Sold off at the end',
  production: 'The first order',
  reorder: 'The second order',
  tooling: 'Tools and papers for the factory',
  test: 'Test lab',
  market: 'Asking buyers',
  campaign: 'Campaign',
  cure: 'A part made to measure',
  fix: 'Setting the line up again',
  storage: 'Storage',
  returns: 'Phones brought back',
  repairs: 'Repairs under warranty',
};
/** What a payment is called, on the page and in the list of the month. */
export const paymentName = (kind: PaymentKind): string =>
  NAMES[kind] ??
  { opening: 'Money to begin with', pay: 'Pay and rent', interest: 'Interest' }[
    kind as 'opening' | 'pay' | 'interest'
  ];

/** The honest page of a phone: money in, then every cost, and what is left. */
export function pageOf(product: Product): ProductPage {
  const { sums, tally, order, made, rounds } = product;
  const each = eachOf(product);
  const sold = soldBy(tally);
  /** Phone-weeks in the warehouse. */
  const kept = -(sums.storage ?? 0) / STORAGE;
  const counts: Partial<Record<PaymentKind, [count: number, each: Cents]>> = {
    sales: [sold, each.received],
    clearance: [product.cleared, each.cleared],
    production: [order.units, order.unitCost],
    test: [rounds, -(sums.test ?? 0) / Math.max(1, rounds)],
    storage: [kept, STORAGE],
    returns: [tally.returned, each.returned],
    repairs: [tally.repaired, each.repaired],
  };
  const lines = (Object.keys(NAMES) as PaymentKind[]).flatMap((kind): PageLine[] => {
    const amount = sums[kind];
    if (!amount) return [];
    const [count, one] = counts[kind] ?? [];
    return [{ kind, name: NAMES[kind]!, amount, ...(count && { count, each: one }) }];
  });
  return {
    lines,
    profit: totalOf(sums),
    sold,
    made,
    note: 'Pay and rent are not on this page. They belong to the company.',
  };
}

/** What a campaign has done, in the units in which it was promised. */
export interface CampaignResult {
  cost: Cents;
  /** Phones that were sold because of it, and what they brought after what they cost. */
  adds: number;
  margin: Cents;
}
/** Null where there was none. Until the sale is over it counts what is still to come as sold. */
export function campaignResult(product: Product): CampaignResult | null {
  const { order, tally, demand, made, coming, closed } = product;
  if (order.campaign === 'none' || !order.reach) return null;
  const units = made + (coming?.units ?? 0);
  // A sale that was ended early is compared with the same number of weeks.
  const weeks = closed === null ? weeksFor(product.score) : tally.weeks.length;
  const quiet = { ...product, demand: whole((demand * order.quiet) / order.reach) };
  const without = playOut(quiet, newTally(units), weeks).sold;
  const stock = units - soldBy(tally);
  const sold = closed === null ? playOut(product, { ...tally, stock }).sold : soldBy(tally);
  const adds = Math.max(0, sold - without);
  return { cost: order.campaignCost, adds, margin: adds * eachOf(product).margin };
}

export interface Prospect {
  /** Weeks left on the shelf. */
  weeks: number;
  /** How it ends if nothing more is done, with everything that was paid so far. */
  end: Ending & { profit: Cents };
  /** What it would come to if the rest were cleared today. */
  clearedNow: Cents;
}
/** What is still to come for a phone on sale, now that its first weeks are known. */
export function prospectOf(product: Product): Prospect {
  const { tally, coming, sums } = product;
  // Phones on their way arrive within three weeks and are counted as if they stood there already.
  const stock = tally.stock + (coming?.units ?? 0);
  const end = playOut(product, { ...tally, stock });
  const so = totalOf(sums);
  return {
    weeks: weeksFor(product.score) - tally.weeks.length,
    end: { ...end, profit: so + end.earned },
    clearedNow: so + stock * eachOf(product).cleared,
  };
}
