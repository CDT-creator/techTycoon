import type { BuyerId } from '../../design/types';
import { appealOf, MOST, priceFactor, valueAt } from '../points';
import { hundredth, whole, within } from '../rounding';

/**
 * How much a price moves a group. Everyday buyers are the measure. Students count every dollar in both
 * directions, creators pay for what they need, and in an office it is somebody else's money.
 */
interface Temper {
  /** Points of Value they take off for every tenth above what they would pay. */
  dear: number;
  /** How quickly they stay away above it, and how quickly more of them come below the fair price. */
  flee: number;
  come: number;
  /** However cheap it is, no more than so many times the usual crowd comes. */
  most: number;
  says: string;
}
const TEMPERS: Record<BuyerId, Temper> = {
  students: { dear: 0.8, flee: 3, come: 2.6, most: 1.9, says: 'Students count every dollar.' },
  everyday: { dear: 0.6, flee: 2, come: 2, most: 1.5, says: 'Everyday buyers compare prices.' },
  creators: {
    dear: 0.3,
    flee: 1,
    come: 1,
    most: 1.15,
    says: 'Creators forgive a price for the right camera.',
  },
  power: { dear: 0.4, flee: 1.4, come: 1.4, most: 1.3, says: 'Power users pay for speed.' },
  business: {
    dear: 0.35,
    flee: 1.1,
    come: 0.7,
    most: 1.1,
    says: 'In an office it is somebody else’s money.',
  },
};
export const temperOf = (group: BuyerId) => TEMPERS[group];

/** What buyers think of a price, in points of Value: all three up to what they would pay. */
export const feltAt = (price: number, worth: number, group: BuyerId) =>
  hundredth(within(MOST.value - TEMPERS[group].dear * 10 * (price / worth - 1), 0, MOST.value));

/** A sale as far as the price decides it. */
export interface Offered {
  group: BuyerId;
  price: number;
  /** What the reviewers find fair, and what these buyers would really pay. */
  fair: number;
  worth: number;
  /** What the reviewers give, and how much better or worse buyers talk about it. */
  score: number;
  word: number;
}

/**
 * Of the people who see it, so many buy, as a share. It can pass 1: a low price brings people in. Between the
 * fair price and what they would pay nobody is lost and nobody is won.
 */
export function buyingShare({ group, price, fair, worth, score, word }: Offered): number {
  const rated = score - valueAt(price, fair) + feltAt(price, worth, group) + word;
  const { flee, come, most } = TEMPERS[group];
  const low = Math.min(fair, worth);
  const moved =
    price > worth
      ? priceFactor(price, worth, flee)
      : price < low
        ? priceFactor(price, low, come, most)
        : 1;
  return appealOf(hundredth(within(rated, 0, 10))) * moved;
}
/** Phones wanted in the first sixteen weeks, out of so many people who see it. */
export const demandFor = (reach: number, offered: Offered) => whole(reach * buyingShare(offered));
