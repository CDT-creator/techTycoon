import { FIRST_YEAR } from '../../design/years';
import { REORDER_DAYS } from '../decide';
import { shareOf } from '../market';
import { printed } from '../points';
import { buyingShare } from '../price/temper';
import type { FirstWeek } from '../sale/firstWeek';
import { weeksFor } from '../sale/week';
import type { Product } from '../types';

/** What a score is called, from its least points on. */
const CALLED: readonly (readonly [least: number, title: string])[] = [
  [9, 'As good as phones get'],
  [8, 'People will ask for it by name'],
  [7, 'A good phone'],
  [6, 'A decent phone'],
  [5, 'A phone for some'],
  [4, 'A hard sell'],
  [3, 'Most people will walk past'],
  [0, 'Nobody will thank you for it'],
];
export const titleOf = (score: number) => CALLED.find(([least]) => printed(score) >= least)![1];

type Sold = Pick<Product, 'group' | 'score' | 'word' | 'price' | 'fair' | 'worth'>;
/** Of a hundred people who see it, so many buy one. A price above the fair one sends some of them away. */
export const buyersIn100 = (sold: Sold) =>
  Math.min(100, Math.round(100 * buyingShare({ ...sold, worth: sold.worth ?? sold.fair })));
/** A price below it does not make a phone better. It brings more people to the shop. */
const LURED = 1.025;

/** So much better or worse than the papers, in points, is worth a sentence. */
const HEARD = 0.15;

/**
 * What the total means, in plain sentences: who buys, whether it was to be expected, and what follows.
 * `products` are all the phones of the company: the shops compare with the one before.
 */
export function meaningOf(product: Product, products: readonly Product[]): string[] {
  const { score, word, order, launched, price, fair, worth } = product;
  const before = products.findLast((p) => p.launched < launched)?.score ?? null;
  const buy = buyersIn100(product);
  const { low, high } = order.score;
  const third = (high - low) / 3;
  const hoped =
    score > high - third
      ? 'That is at the top of what you hoped for.'
      : score < low + third
        ? 'That is at the bottom of what you hoped for.'
        : 'That is about what you expected.';
  const heard =
    word >= HEARD
      ? 'People like it a little better than the papers do.'
      : word <= -HEARD
        ? 'People like it a little less than the papers do.'
        : null;
  return [
    buy
      ? `Of 100 people who see it, ${buy} will buy one.`
      : 'Hardly anybody who sees it will buy one.',
    ...(price * LURED <= fair ? ['The low price brings more of them to look.'] : []),
    ...(worth && price > worth
      ? [`They would have gone to $${count(worth)}, and no further.`]
      : []),
    hoped,
    ...(heard ? [heard] : []),
    ...(weeksFor(score) > weeksFor(0)
      ? [`Shops keep a phone like this for ${weeksFor(score)} weeks.`]
      : []),
    roomLine(score, before),
  ];
}

/** What the shops think of the next phone of somebody who sold them this one, after the one before it. */
function roomLine(score: number, before: number | null): string {
  const roomAfter = (lastScore: number | null) => shareOf({ lastScore }, FIRST_YEAR);
  const more = roomAfter(score) / Math.max(roomAfter(before), 1e-9);
  if (more > 1.02) return 'Shops will make a little more room for your next one.';
  if (more < 0.98) return 'Shops will find a little less room for your next one.';
  return 'Shops will find as much room for your next one.';
}

const count = (n: number) => Math.round(n).toLocaleString('en-GB');

/** Whether the order was right, now that the first week is known. */
export function stockLine(
  { ahead, emptyIn, week, doubted }: FirstWeek,
  { order }: Product,
): string {
  if (doubted)
    return 'That was before anybody read what Bench Nine found out about your box. What you say to it will count.';
  const units = count(order.units);
  if (emptyIn === week.week)
    return `At this pace all ${units} are gone within the week, and more people want one.`;
  if (emptyIn !== null)
    return `At this pace your ${units} are gone in week ${emptyIn}. A second order takes ${REORDER_DAYS} days.`;
  if (ahead.left === 0) return `At this pace your ${units} are just enough.`;
  return `At this pace your ${units} will do, and about ${count(ahead.left)} will be left.`;
}
