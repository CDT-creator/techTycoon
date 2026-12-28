import type { Shelves } from '../design/days';
import type { PhoneDesign } from '../design/types';
import { fitFor } from '../design/suits';
import { type Bug, bugsIn } from './bugs';
import { besides, type Neighbour, neighboursFor } from './price/rivals';
import type { Place, Product } from './types';
import { type PartVerdict, type Verdict, verdictOn } from './verdict';
import { type Cure, cureFor } from './verdict/cures';
import { faultName } from './work/faults';

/**
 * Everything the four reviewers know about a phone: the numbers, what caused them and where each
 * can be put right. The sentences they make of it are written elsewhere.
 */
export interface Review extends Verdict {
  /** For the reviewer of Fit: the weakest score, and what would have helped it, if anything. */
  weakest: { line: PartVerdict['cause']; cure: Cure | null };
  /** For the reviewer of Value: how far from fair, and whose phones say so. */
  against: number;
  below: Neighbour | undefined;
  above: Neighbour | undefined;
  /** For the reviewer of Reliability: what was found in a week, the worst first. */
  bugs: Bug[];
  fault: string | null;
  /** For the reviewer of Design: what stood out, for good and, if anything did, for ill. */
  stoodOut: { best: PartVerdict['cause']; worst: PartVerdict['cause'] | null };
  /** What the buyers say about it among themselves, added to the score of the reviewers. */
  word: number;
}

export function reviewOf(product: Product, design: PhoneDesign): Review {
  const { year, day, group, price, fair, bugs, rounds, fault, order, word, mistrust } = product;
  const shop: Shelves = { year, day };
  const verdict = verdictOn({
    design,
    shop,
    group,
    price,
    fair,
    bugs: bugs.length,
    rounds,
    fault,
    fans: order.fans,
    mistrust,
  });
  const fit = fitFor(design, group);
  const weak = fit.lines.reduce((a, b) => (b.effect < a.effect ? b : a));
  const looks = verdict.parts.design.lines.filter((l) => l.place);
  const extreme = (sign: 1 | -1) =>
    looks.reduce((a, b) => (b.effect * sign > a.effect * sign ? b : a));
  const worst = extreme(-1);
  return {
    ...verdict,
    // What was printed on launch day stays printed, whatever the rules say since then.
    score: product.score,
    weakest: {
      line: verdict.parts.fit.cause,
      // Every change that might have helped is tried on the phone, so only when somebody asks.
      get cure() {
        return weak.effect < 0 ? cureFor(design, group, weak.score) : null;
      },
    },
    against: price / fair - 1,
    ...besides(neighboursFor(group, shop), product.parts.fit),
    bugs: bugsIn(bugs, design),
    fault: fault && faultName(fault),
    stoodOut: { best: extreme(1), worst: worst.effect > 0 ? null : worst },
    word,
  };
}

/** Where the reviewer of a part sends the maker to put it right. */
export const placeOf = (part: PartVerdict): Place | undefined => part.cause.place;
