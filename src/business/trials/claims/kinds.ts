import { along, type Curve } from '../../../design/engineering/maths';
import { typical } from '../../../design/engineering';
import type { BuyerId, PhoneDesign } from '../../../design/types';
import { hoursOf, fallLimit, plugsOf, waterLimit } from '../limits';
import type { Claim, ClaimKind } from '../types';

export { claimFigure, claimLine } from '../../../design/claims';

/** What can stand on a box, each with a number the maker chooses. */
export const CLAIM_KINDS: readonly ClaimKind[] = ['fall', 'water', 'hours', 'plugs', 'nits'];
/** More lines than this and a box is a leaflet. */
export const MOST_CLAIMS = 3;

/** Minutes of water that a buyer of a year would call ordinary. For long nobody expected any. */
const USUAL_WATER: Curve = [
  [2007, 5],
  [2013, 8],
  [2016, 15],
  [2018, 30],
  [2026, 45],
];
const USUAL_PLUGS: Curve = [
  [2007, 6],
  [2012, 9],
  [2016, 10],
  [2026, 12],
];

interface Kind {
  name: string;
  /** What a buyer of a year would expect without being told. */
  usual(year: number): number;
  /** What this phone really does. */
  truth(design: PhoneDesign, seed: number): number;
  /** The ends of the dial. */
  min: number;
  step: number;
  /** The most anybody could print without being laughed at, as a multiple of the usual. */
  far: number;
  /** How much each group cares, 0 to 1. */
  care: Record<BuyerId, number>;
}

export const kinds: Record<ClaimKind, Kind> = {
  fall: {
    name: 'A fall',
    usual: (year) => 0.3 + typical(year).toughness * 1.9,
    truth: (design, seed) => fallLimit(design, seed, 'corner').most,
    min: 0.5,
    step: 0.1,
    far: 2.4,
    care: { students: 0.8, everyday: 1, creators: 0.4, power: 0.4, business: 0.7 },
  },
  water: {
    name: 'Water',
    usual: (year) => along(year, ...USUAL_WATER),
    truth: (design) => Math.floor(waterLimit(design, 1).most),
    min: 5,
    step: 5,
    far: 5,
    care: { students: 0.5, everyday: 0.9, creators: 0.8, power: 0.4, business: 0.5 },
  },
  hours: {
    name: 'Hours of use',
    usual: (year) => typical(year).hours,
    truth: hoursOf,
    min: 1,
    step: 0.5,
    far: 2.5,
    care: { students: 0.7, everyday: 0.8, creators: 0.5, power: 0.8, business: 1 },
  },
  plugs: {
    name: 'The plug',
    usual: (year) => along(year, ...USUAL_PLUGS),
    truth: plugsOf,
    min: 1,
    step: 1,
    far: 4,
    care: { students: 0.4, everyday: 0.3, creators: 0.2, power: 0.6, business: 0.7 },
  },
  nits: {
    name: 'Brightness',
    usual: (year) => typical(year).brightness,
    truth: ({ display }) => display.brightness,
    min: 100,
    step: 50,
    far: 2.5,
    care: { students: 0.4, everyday: 0.4, creators: 1, power: 0.8, business: 0.3 },
  },
};

/** What somebody at home measures it with, as it is sent along with the letter. */
const TOOLS: Record<ClaimKind, string> = {
  fall: 'the tape measure',
  water: 'the bucket',
  hours: 'the kitchen clock',
  plugs: 'four pages of tally marks',
  nits: 'the light meter',
};
export const toolFor = (kind: ClaimKind) => TOOLS[kind];

const onStep = (n: number, { min, step }: Pick<Kind, 'min' | 'step'>) =>
  Number((min + Math.round((n - min) / step) * step).toFixed(1));

/** The dial of a claim, in a year. */
export function claimDial(kind: ClaimKind, year: number) {
  const k = kinds[kind];
  return { min: k.min, step: k.step, max: onStep(k.usual(year) * k.far, k) };
}
/** Where the dial begins: what the phone is known to do, or what is ordinary. */
export function firstValue(kind: ClaimKind, year: number, known: number | undefined): number {
  const { min, max, step } = claimDial(kind, year);
  const from = known ?? kinds[kind].usual(year);
  const down = min + Math.floor((from - min) / step + 1e-6) * step;
  return Number(Math.min(max, Math.max(min, down)).toFixed(1));
}

/** A phone without a plug has nothing to claim about it. */
export const mayClaim = (kind: ClaimKind, design: PhoneDesign) =>
  kind !== 'plugs' || design.details.port !== 'none';

/** The lines of a box that this phone can carry, in their order. A save may hold anything. */
export const claimsOf = (design: PhoneDesign): Claim[] =>
  (design.box.claims ?? []).filter(({ kind }) => mayClaim(kind, design));

/** The phone without the lines it can no longer carry, such as one about a plug that is gone. */
export function withoutStrayClaims(design: PhoneDesign): PhoneDesign {
  const claims = claimsOf(design);
  const { claims: printed = [], ...box } = design.box;
  if (claims.length === printed.length) return design;
  return { ...design, box: { ...box, ...(claims.length > 0 && { claims }) } };
}
