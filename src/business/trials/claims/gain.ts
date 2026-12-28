import type { BuyerId, PhoneDesign } from '../../../design/types';
import type { Project } from '../../types';
import type { Claim } from '../types';
import { claimsOf, kinds } from './kinds';
import { allProved } from './proof';

/** What the boldest claim is worth with people who care about nothing else. */
const BOLDEST = 0.15;
/** A claim begins to be heard at this share of what is usual, and is as loud as it gets at the other. */
const HEARD = { from: 0.85, all: 1.7 };
/** Who reads one line reads the next with less attention. */
const READ = [1, 0.6, 0.35];

/** How bold a claim sounds to a buyer of the year, 0 to 1. The box alone decides, not the phone. */
export function boldness({ kind, value }: Claim, year: number): number {
  const against = value / kinds[kind].usual(year);
  return Math.min(1, Math.max(0, (against - HEARD.from) / (HEARD.all - HEARD.from)));
}

/** More people of a group who pick the phone up because of one claim, by itself. */
export const gainOfOne = (claim: Claim, group: BuyerId, year: number) =>
  BOLDEST * kinds[claim.kind].care[group] * boldness(claim, year);

/** And because of all of them together: 0.06 is six in a hundred. */
export const gainOf = (design: PhoneDesign, group: BuyerId): number =>
  Number(
    claimsOf(design)
      .map((claim) => gainOfOne(claim, group, design.year))
      .toSorted((a, b) => b - a)
      .reduce((sum, gain, i) => sum + gain * (READ[i] ?? 0), 0)
      .toFixed(4),
  );

/** How a sale can end on which somebody doubts the box from the first day, as a share of the usual. */
const AT_WORST = 0.4;
/**
 * The forecast counts with every claim that somebody has seen to be true. With one that nobody has
 * seen, its low end is that of a phone whose box is doubted on launch day. That is the uneasy feeling.
 */
export const uneasiness = (design: PhoneDesign, project: Project, seed: number) =>
  allProved(design, project, seed) ? 1 : AT_WORST;
