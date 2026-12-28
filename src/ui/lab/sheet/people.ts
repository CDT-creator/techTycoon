import type { Buyer, Fit } from '../../../design/buyers';
import type { ScoreId } from '../../../design/engineering';
import { fitWith } from '../../../design/suits';
import type { BuyerId, PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { scoreNames } from '../../device/phones';
import { measure } from '../../kit';

export { bestFor, betterFor } from '../../../design/suits';

/** Whole dollars, for prices in a shop: "$250". */
export const dollars = (n: number) => `$${measure(Math.round(n))}`;

export const percent = (n: number) => `${Math.round(n * 100)}%`;

/** How many people, short: "4.8 million" or "400,000". */
export const crowd = (n: number) =>
  n >= 1e6
    ? `${(n / 1e6).toFixed(1).replace('.0', '')} million`
    : measure(Math.round(n / 1000) * 1000);

/** The scores a group cares about, the one that counts most first. */
export const byWeight = ({ weights }: Buyer) =>
  (Object.entries(weights) as [ScoreId, number][]).sort(([, a], [, b]) => b - a).map(([id]) => id);

/** "Camera, battery and screen". */
export function weighsMost(buyer: Buyer): string {
  const names = byWeight(buyer)
    .slice(0, 3)
    .map((id, i) => (i ? scoreNames[id].toLowerCase() : scoreNames[id]));
  const last = names.pop() ?? '';
  return names.length ? `${names.join(', ')} and ${last}` : last;
}

/** A group in the middle of a sentence: "creators", "business buyers". */
const CALLED: Record<BuyerId, string> = {
  students: 'students',
  everyday: 'everyday buyers',
  creators: 'creators',
  power: 'power users',
  business: 'business buyers',
};
export const called = (id: BuyerId) => CALLED[id];
export const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/**
 * How a phone suits a group of buyers, in the units the player reads. The one place that asks
 * for the interface. Show `value`, and compare with `exact`.
 */
export const fitFor = (design: PhoneDesign, id: BuyerId): Fit =>
  fitWith(figuresOf(design), id, design.year);

/** The most Fit there is, and what a phone gets that grants every wish exactly. */
export const MOST_FIT = 4;
export const WISHES_MET = 3;

const WORDS: [least: number, words: string][] = [
  [3.2, 'More than they asked for'],
  [WISHES_MET - 0.05, 'What they asked for'],
  [2.5, 'Close to their wishes'],
  [1.8, 'Some way from their wishes'],
  [0, 'Not the phone they want'],
];
export const fitWords = (fit: number) => WORDS.find(([least]) => fit >= least)![1];
