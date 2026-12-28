import {
  type Cents,
  eachOf,
  type OrderAnswer,
  type Plan,
  type PriceAnswer,
} from '../../../business';

/**
 * Money out against phones sold. It is the same picture on both screens: before the order every phone
 * is paid for when it is made, and after it all of them are paid for at once.
 */
export interface Bill {
  /** Paid before the first phone is sold. */
  paid: Cents;
  /** Paid on top for each phone. */
  each: Cents;
  /** What comes in for each phone that is sold. */
  received: Cents;
  /** There are no more than so many to sell. */
  units: number;
  /** Phones after which the money is back. Null when it never is. */
  back: number | null;
}

export const paidAt = ({ paid, each }: Bill, phones: number): Cents => paid + each * phones;
export const earnedAt = ({ received, units }: Bill, phones: number): Cents =>
  received * Math.min(phones, units);

/** As long as nothing is ordered. */
export const billBefore = (
  { received, breakEven }: PriceAnswer,
  spent: Cents,
  unitCost: Cents,
): Bill => ({ paid: spent, each: unitCost, received, units: Infinity, back: breakEven });

/** With an order: the phones are paid for, whoever buys them. */
export function billAfter(
  plan: Plan,
  { units, cost, payback }: OrderAnswer,
  campaign: Cents,
): Bill {
  return {
    paid: plan.spent + campaign + cost,
    each: 0,
    received: eachOf(plan).received,
    units,
    back: payback !== null && payback <= units ? payback : null,
  };
}
