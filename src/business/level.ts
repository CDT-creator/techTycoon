import { template } from '../design/templates';
import { figuresOf } from '../design/worked';
import { FIRST_YEAR } from '../design/years';
import { cents, hundredth } from './rounding';
import type { Cents } from './types';

const middleCost = (year: number) => figuresOf(template(year, 'middle')).cost.total;
const levels = new Map<number, number>();

/**
 * How dear a year is: what its middle phone costs to make, over that of 2007. A company that opens
 * later finds dearer parts, so its money, its pay and every bill grow by the same measure and the
 * first launch stays as large a bet.
 */
export function levelIn(year: number): number {
  const level = levels.get(year) ?? hundredth(middleCost(year) / middleCost(FIRST_YEAR));
  levels.set(year, level);
  return level;
}

/** The fixed prices of 2007, in dollars. */
const PRICES = {
  start: 2_500_000,
  /** The most the bank lends, by itself, once cash is gone. */
  credit: 1_000_000,
  /** Pay and rent, at the end of each month. */
  pay: 30_000,
  /** A round in the test lab. */
  test: 25_000,
  /** Tools and papers for the factory, with the first phones off the line. */
  tooling: 120_000,
  /** Asking buyers what they think, before the order. */
  market: 15_000,
  /** Having a part made to measure, so that the design can stay as it is. */
  cure: 40_000,
  /** Taking a fault out of the line. */
  fix: 30_000,
  /** One prototype more, built by hand to be broken on the rig. */
  proto: 4_000,
  /** Stickers over a claim, and the letters that go with them. */
  sorry: 30_000,
};
export type Price = keyof typeof PRICES;

/** What something costs in a year, in whole hundreds of dollars. */
export const priceOf = (what: Price, year: number): Cents =>
  cents(Math.round((PRICES[what] * levelIn(year)) / 100) * 100);
