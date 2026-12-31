import { addUp } from '../design/engineering/rounding';
import { hundredth, onLine, tenth, within } from './rounding';
import type { ScoreParts } from './types';

/** The most each part of the score can earn. */
export const MOST: ScoreParts = { fit: 4, value: 3, reliability: 2, design: 1 };

/** The score of a phone. Value is counted in hundredths, so that every step of the price is felt. */
export const scoreOf = ({ fit, value, reliability, design }: ScoreParts) =>
  hundredth(within(fit + value + reliability + design, 0, 10));
/** As the reviewers print it. */
export const printed = tenth;
/** The four parts as they are printed. They add up to the printed score, to the last digit. */
export function printedParts({ fit, value, reliability, design }: ScoreParts): ScoreParts {
  const parts = addUp([fit, value, reliability, design], 0.1);
  return { fit: parts[0]!, value: parts[1]!, reliability: parts[2]!, design: parts[3]! };
}

/** Points of Value lost for every tenth above the fair price. At half as much again none is left. */
const DEAR = 0.6;
/** A price at or below the fair one earns all three points. Going lower wins buyers, not points. */
export const valueAt = (price: number, fair: number) =>
  hundredth(within(MOST.value - DEAR * 10 * (price / fair - 1), 0, MOST.value));

/** Share of the buyers reached who buy, for a score. Straight lines between these points. */
const APPEAL = [
  [0, 0],
  [3, 0.05],
  [5, 0.2],
  [7, 0.5],
  [8, 0.7],
  [9, 0.9],
  [10, 1],
] as const;
export const appealOf = (score: number) => onLine(within(score, 0, 10), APPEAL);

/** A price under the fair one brings half as many buyers again at most. */
const RUSH = 1.5;
/** How many more or fewer people buy at a price than at the fair one. `moves` is how much a price moves them. */
export const priceFactor = (price: number, fair: number, moves = 2, most = RUSH) =>
  Math.min(most, (fair / price) ** moves);

const BUG = 0.1;
/** What the bugs that are left in it take away from one whole point. */
export const bugPoints = (left: number) => tenth(Math.max(0, 1 - left * BUG));
/** What the reviewers think of the testing that was done: nothing, one round, two or three. */
export const testPoints = (rounds: number) => [0, 0.2, 0.4, 0.5][Math.min(3, rounds)]!;
/** What reviewers take off once a box of the same maker has promised too much. */
export const mistrustPoints = (weight = 0) => (weight ? Math.max(0.1, tenth(weight * 0.12)) : 0);
/** A fault from the factory that was shipped all the same. */
export const FAULT_POINTS = 0.4;

const COOL = { most: 0.5, held: 0.9, skin: 38 };
/**
 * Half a point for a phone that keeps cool: a tenth less for every 5 points of speed lost below
 * 90%, and for every 2 °C, or part of them, above 38 °C at the back.
 */
export function heatPoints({ held, skin }: { held: number; skin: number }) {
  const slower = Math.floor(Math.max(0, COOL.held - held) / 0.05 + 1e-6);
  const hotter = Math.ceil(Math.max(0, skin - COOL.skin) / 2 - 1e-6);
  return tenth(Math.max(0, COOL.most - 0.1 * (slower + hotter)));
}
