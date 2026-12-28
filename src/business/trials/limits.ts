import { along, type Curve } from '../../design/engineering/maths';
import { dropsOf } from '../../design/engineering/scores/hand';
import type { PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import { tenth, within } from '../rounding';
import { dropOf, offBy } from '../work/measured';

/**
 * What a phone can take, worked out from the figures the game already has: the water rating, the
 * glass, the frame, its thickness and strength. The rig, the claims on the box and the reviewers all
 * ask here, so what is seen to break is what is written.
 */

/** Something on a phone that gives way before the rest does. */
export type WeakPlace =
  | 'glass'
  | 'back'
  | 'frame'
  | 'lid'
  | 'port'
  | 'socket'
  | 'pen'
  | 'card'
  | 'speaker'
  | 'screen'
  | 'battery'
  | 'glue'
  | 'keys'
  | 'cover';

/** Which way down it falls. A corner is the worst: all of the weight lands on one point. */
export type Side = 'corner' | 'edge' | 'face' | 'back';
export const SIDES_DOWN: readonly Side[] = ['corner', 'edge', 'face', 'back'];

export interface Limit {
  /** The most it takes. */
  most: number;
  /** What goes first beyond that. */
  first: WeakPlace;
}

const weakest = (list: readonly (readonly [most: number, first: WeakPlace])[]): Limit => {
  const [most, first] = list.reduce((low, one) => (one[0] < low[0] ? one : low));
  return { most, first };
};

/** Metres of fall onto stone. From a corner it is the very figure that the lab measures. */
export function fallLimit(design: PhoneDesign, seed: number, side: Side): Limit {
  const f = factsOf(design);
  const measured = tenth(dropOf(f) * offBy(seed, design, 'drop'));
  const goes = dropsOf(f).weakest;
  const first: WeakPlace = goes === 'back' ? 'back' : goes === 'frame' ? 'frame' : 'glass';
  if (side === 'corner') return { most: measured, first };
  // Flat, the force is spread, and only the part that lands has to bear it.
  const [bears, lands] = {
    edge: [f.frame.toughness, 'frame'],
    face: [f.glass.toughness, 'glass'],
    back: [f.back.toughness, 'back'],
  }[side] as [number, WeakPlace];
  return { most: tenth(measured * (1.12 + 0.75 * bears)), first: lands };
}

/** The rating holds so deep, in metres, for as long as half an hour. */
const DEEP_SEAL: Curve = [
  [2016, 1.5],
  [2019, 2],
  [2020, 4],
  [2022, 6],
];
/** Minutes in water at the depth its seals were made for. The ratings promise thirty. */
const SEALS: Record<
  PhoneDesign['inside']['water'],
  { depth(year: number): number; stays: number }
> = {
  none: { depth: () => 0.1, stays: 0.6 },
  splash: { depth: () => 0.2, stays: 4 },
  ip67: { depth: () => 1, stays: 42 },
  ip68: { depth: (year) => along(year, ...DEEP_SEAL), stays: 46 },
};
/** However shallow, water finds its way in the end: this much longer at most. */
const LONGER = 3;

/** Minutes until water is inside, at a depth in metres, and where it came in. */
export function waterLimit(design: PhoneDesign, depth: number): Limit {
  const { details, inside } = design;
  const seal = SEALS[inside.water];
  const ways: [number, WeakPlace][] = [
    [details.port === 'none' ? 9 : details.port === 'magnetic' ? 1.12 : 1, 'port'],
    [1.06, 'speaker'],
  ];
  if (details.openBack) ways.push([0.7, 'lid']);
  if (details.stylus) ways.push([0.85, 'pen']);
  if (details.cardSlot) ways.push([0.92, 'card']);
  if (details.headphone) ways.push([0.95, 'socket']);
  const { most, first } = weakest(ways);
  // Every opening is one more seal that has to be right.
  const snug = Math.max(0.8, 1 - 0.04 * (ways.length - 2));
  const deep = Math.min(LONGER, (seal.depth(design.year) / Math.max(depth, 0.05)) ** 1.5);
  return { most: seal.stays * snug * deep * Math.min(1.12, Math.max(0.9, most)), first };
}

/** Kilograms on its back, with its ends on two rails. */
const STANDS = 76;
export function bendLimit(design: PhoneDesign): Limit {
  const f = factsOf(design);
  const most = STANDS * f.strength ** 0.9;
  return weakest([
    [most * (f.glass.toughness > 0.7 ? 1.2 : 1.02), 'glass'],
    [most * (design.details.openBack ? 0.96 : 1.3), 'lid'],
    [most * (0.86 + f.frame.toughness * 0.3), 'frame'],
  ]);
}

/** Batteries have learned to bear the cold, and pictures made of liquid not to freeze. */
const COLD_BATTERY: Curve = [
  [2007, -12],
  [2014, -18],
  [2026, -24],
];
const COLD_LCD: Curve = [
  [2007, -16],
  [2015, -21],
  [2026, -27],
];
const HOT_LCD: Curve = [
  [2007, 66],
  [2015, 74],
  [2026, 82],
];
/** Backs that are held on by glue and nothing else. */
const GLUED = ['glass', 'ceramic', 'leather', 'wood', 'fabric'];

/** Degrees Celsius it works at: the coldest and the hottest, and what gives up beyond them. */
export function climateLimits(design: PhoneDesign): { cold: Limit; hot: Limit } {
  const f = factsOf(design);
  const { year } = f;
  const lcd = f.panel.kind === 'lcd';
  const cold = weakest([
    [-along(year, ...COLD_BATTERY), 'battery'],
    ...(lcd ? ([[-along(year, ...COLD_LCD), 'screen']] as const) : []),
    ...(f.glass.id === 'pressFilm' ? ([[8, 'glass']] as const) : []),
  ]);
  const hot = weakest([
    // Whatever sheds more heat by itself has more to spare.
    [66 + within((f.carry - f.load) * 2.4, -4, 9), 'battery'],
    ...(lcd ? ([[along(year, ...HOT_LCD), 'screen']] as const) : []),
    ...(GLUED.includes(f.back.look) && !design.details.openBack ? ([[71, 'glue']] as const) : []),
    ...(f.back.look === 'plastic' ? ([[77, 'back']] as const) : []),
  ]);
  return {
    cold: { ...cold, most: -Math.round(cold.most) },
    hot: { ...hot, most: Math.round(hot.most) },
  };
}

/** Thousands of times each plug goes in and out before it is loose. */
const PLUGS: Record<PhoneDesign['details']['port'], number> = {
  barrel: 14,
  mini: 5,
  micro: 9,
  reversible: 12,
  magnetic: 32,
  none: Infinity,
};
/** What a front button takes, in thousands of plugs that go by meanwhile. For each of them it is pressed forty times. */
const BUTTONS: Record<PhoneDesign['front']['button'], number> = {
  none: Infinity,
  touch: Infinity,
  trackball: 6,
  arrows: 10,
  letters: 13,
  keys: 15,
  round: 11,
  pill: 13,
};
export const plugLimit = ({ details, frame }: PhoneDesign, toughness: number) =>
  Math.round(
    PLUGS[details.port] * (frame.material.startsWith('plastic') ? 0.94 : 0.9 + 0.2 * toughness),
  );

/** Thousands of plugs, and all that is pressed and opened meanwhile. */
export function wearLimit(design: PhoneDesign): Limit {
  const f = factsOf(design);
  const plug = plugLimit(design, f.frame.toughness);
  return weakest([
    [plug, 'port'],
    [BUTTONS[design.front.button], 'keys'],
    [design.details.openBack ? 7 : Infinity, 'lid'],
    [design.camera.housing === 'slider' ? 8 : Infinity, 'cover'],
    [design.details.simTray ? 38 : 60, 'keys'],
  ]);
}
/** What its plug alone takes, for a claim about it. A phone without one has nothing to wear out. */
export const plugsOf = (design: PhoneDesign) =>
  design.details.port === 'none' ? 0 : plugLimit(design, factsOf(design).frame.toughness);

/** The hours that the lab measures. */
export const hoursOf = (design: PhoneDesign, seed: number) =>
  tenth(factsOf(design).hours * offBy(seed, design, 'hours'));
