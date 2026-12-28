import { clamp, share, total } from '../maths';
import type { Score } from '../types';

export type Points = [effect: number, text: string];

/** Whole points that add up exactly. Leaves out what makes no difference, down to three. */
export function tally(points: (Points | false)[]): Score {
  const reasons = points
    .filter((p) => p !== false)
    .map(([effect, text]) => ({ text, effect: Math.round(effect) || 0 }))
    .sort((p, q) => q.effect - p.effect);
  while (reasons.length > 3) {
    const idle = reasons.findIndex((p) => p.effect === 0);
    if (idle < 0) break;
    reasons.splice(idle, 1);
  }
  const sum = total(reasons.map((p) => p.effect));
  // Past either end, the strongest reason gives way.
  if (sum > 100) reasons[0]!.effect -= sum - 100;
  if (sum < 0) reasons[reasons.length - 1]!.effect -= sum;
  return { value: clamp(sum, { min: 0, max: 100 }), reasons };
}

/** Share of the points for a part against the year's best. Each halving loses `loss`. */
export const against = (value: number, top: number, loss: number) =>
  value <= 0 ? 0 : share(1 + Math.log2(Math.min(1, value / Math.max(top, 1e-6))) * loss);

/** Several small things in one line. Null where nobody would notice any of them. */
export function together(list: Points[]): Points | null {
  const felt = list.filter(([points]) => Math.round(points));
  if (!felt.length) return null;
  return [felt.reduce((sum, [n]) => sum + n, 0), felt.map(([, text]) => text).join(' ')];
}
