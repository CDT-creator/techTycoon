import { buyerBy, wishesOf } from '../../design/buyers';
import type { ScoreId } from '../../design/engineering';
import type { Shelves } from '../../design/days';
import { fitFor } from '../../design/suits';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { figuresOf } from '../../design/worked';
import type { Range } from '../types';
import { fairFor } from './fair';
import { type Neighbour, neighboursFor } from './rivals';
import type { Unsure } from './unsure';

/** For each tenth of a point by which they like it better, buyers go this much further with the price. */
const LEAN = 0.06;
/** And this much further for the thing they care about most, where nobody in the shops does it better. */
const STRONG = 0.08;
/** So many points ahead of every rival is something a buyer sees in the shop. */
const AHEAD = 4;
/** However good the phone beside it is, nobody expects this one for less than so much of its fair price. */
const LEAST = 0.88;

/** What a group would really pay. The fair price is what the reviewers find, and buyers have a will of their own. */
export interface Worth {
  fair: number;
  /** Dollars they go to, for a word between -0.4 and 0.4. */
  at(word: number): number;
  /** The score in which it beats everything on sale, if that is the one they care about most. */
  strong: ScoreId | null;
  /** The phone that does more for them and costs little more, or less. Beyond its price they buy that one. */
  beside: Neighbour | null;
}

const heaviest = (group: BuyerId) => {
  const { weights } = buyerBy(group);
  return (Object.keys(weights) as ScoreId[]).reduce((a, b) => (weights[b] > weights[a] ? b : a));
};

function strongPoint(design: PhoneDesign, group: BuyerId, beside: Neighbour[]): ScoreId | null {
  const score = heaviest(group);
  const ours = figuresOf(design).scores[score].value;
  if (ours < wishesOf(group, design.year)[score]) return null;
  return beside.every(({ now }) => ours >= figuresOf(now).scores[score].value + AHEAD)
    ? score
    : null;
}

export function worthOf(
  design: PhoneDesign,
  group: BuyerId,
  shop: Shelves,
  { first }: Unsure,
): Worth {
  const fair = fairFor(design, group).price;
  const { value: fit } = fitFor(design, group);
  const rivals = neighboursFor(group, shop);
  const strong = strongPoint(design, group, rivals);
  const beside = rivals.find((r) => r.fit > fit && r.price <= fair * 1.2) ?? null;
  const pull = strong ? STRONG : 0;
  const most = beside ? Math.max(LEAST * fair, beside.price) : Infinity;
  return {
    fair,
    strong,
    beside,
    at(word) {
      const price = Math.round(Math.min(most, fair * (1 + pull + LEAN * 10 * word)));
      return first ? Math.max(fair, price) : price;
    },
  };
}
/** From the least they may go to, to the most. */
export const worthIn = ({ at }: Worth, { low, middle, high }: Range): Range => ({
  low: at(low),
  middle: at(middle),
  high: at(high),
});
