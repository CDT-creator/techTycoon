import { buyers, type Fit, fitOf } from './buyers';
import type { Figures, ScoreId } from './engineering';
import type { BuyerId, PhoneDesign } from './types';
import { figuresOf } from './worked';

/** Fit out of figures that were worked out already, in whatever units their sentences are. */
export function fitWith({ scores, tastes }: Figures, id: BuyerId, year: number): Fit {
  const plain = Object.fromEntries(
    Object.entries(scores).map(([score, { value }]) => [score, value]),
  ) as Record<ScoreId, number>;
  return fitOf(plain, id, year, tastes[id]);
}

/**
 * How a phone suits a group of buyers: score by score, and what they like or mind beyond
 * the scores. Show `value`, and compare with `exact`.
 */
export const fitFor = (design: PhoneDesign, id: BuyerId): Fit =>
  fitWith(figuresOf(design), id, design.year);

const exactly = (design: PhoneDesign, id: BuyerId) => fitFor(design, id).exact;

/** The group a phone suits best, whoever it is meant for. */
export const bestFor = (design: PhoneDesign): BuyerId =>
  buyers.map(({ id }) => id).reduce((a, b) => (exactly(design, b) > exactly(design, a) ? b : a));

/** A quarter of a point of Fit. Less than that is a matter of taste, and no reason to aim elsewhere. */
const CLEARLY = 0.25;
/** The group that likes a phone clearly better than the one it is meant for, if there is one. */
export function betterFor(design: PhoneDesign): BuyerId | undefined {
  const best = bestFor(design);
  return exactly(design, best) - exactly(design, design.aim) > CLEARLY ? best : undefined;
}
