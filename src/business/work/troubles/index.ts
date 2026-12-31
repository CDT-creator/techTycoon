import type { Facts } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../../design/worked';
import { luck } from '../../luck';
import { buildable } from '../change';
import type { Row, Way } from '../waysOut';
import { budgets } from './budgets';
import { byHand } from './hand';
import type { Asked, Kind, TroubleId } from './kinds';
import { moving } from './moving';

export type { Asked, Kind, TroubleId } from './kinds';

export const kinds: Kind[] = [...budgets, ...byHand, ...moving];
export const isTrouble = (id: unknown): id is TroubleId => kinds.some((k) => k.id === id);

const DUST = 1e-9;
const usedOf = ({ need, have }: Asked) => need / Math.max(have, DUST);

/** One kind as it stands in one phone, on paper and in the hand. */
export interface Found {
  kind: Kind;
  drawn: Asked;
  real: Asked;
  /** Share that is used up in the real thing. Past 1 it is a trouble. */
  used: number;
  /** How much is too much, or missing, in the unit of the trouble and as it is written. */
  amiss: number;
}
const onStep = (n: number, step: number) => Number((Math.round(n / step) * step).toFixed(2));

/** How the slip of one prototype can turn out, beside the ordinary one. */
const BEST = 0.15;
const WORST = 1.55;
/** The part that comes out worse is what the phone asks for, or for these what it gives. */
const GIVES_LESS: readonly TroubleId[] = ['hours', 'signal', 'light', 'sound'];

function findIn(kind: Kind, f: Facts, seed: number): Found | null {
  const drawn = kind.drawn(f);
  if (!drawn) return null;
  // No two prototypes come out alike: from a little better than usual to somewhat worse.
  const worse =
    1 + kind.slips(f) * (BEST + luck(seed, f.d.id, 'prototype', kind.id) * (WORST - BEST));
  const real = GIVES_LESS.includes(kind.id)
    ? { need: drawn.need, have: drawn.have / worse }
    : { need: drawn.need * worse, have: drawn.have };
  const amiss = onStep(onStep(real.need, kind.step) - onStep(real.have, kind.step), kind.step);
  return { kind, drawn, real, used: usedOf(real), amiss: Math.max(0, amiss) };
}

/** Every kind that this phone could have, as the prototype shows it. */
export const foundIn = (design: PhoneDesign, seed: number): Found[] =>
  kinds.flatMap((kind) => findIn(kind, factsOf(design), seed) ?? []);

/** A hair too much is no trouble. Nobody holds a launch for it. */
const HAIR = 0.004;
const isBroken = ({ used, amiss }: Found) => used > 1 + HAIR && amiss > 0;
/** How bad a trouble is, beside the ordinary one of its kind. */
const badness = ({ used, kind }: Found) => (used - 1) / kind.usual;
/** One that is so much of the worst is nearly as likely to be the one that matters. */
const NEARLY = 0.25;

/**
 * Whether a change puts a trouble right for good: it holds in the real phone, or, where the player had chosen a
 * hot chip or a heavy body all along, it is no worse than it was drawn. And it must not bring another one.
 */
function cures(before: PhoneDesign, after: PhoneDesign, id: TroubleId, was: Found[], seed: number) {
  const f = factsOf(after);
  if (!f.fits) return false;
  const good = (kind: Kind) => {
    const old = was.find((o) => o.kind === kind);
    const most = kind.id === id ? usedOf(old!.drawn) : (old?.used ?? 0);
    return (findIn(kind, f, seed)?.used ?? 0) <= Math.max(1, most) + DUST;
  };
  // Most tries fail at the trouble itself, so that is asked first and the long sums last.
  const own = kinds.find((k) => k.id === id)!;
  return good(own) && kinds.every(good) && buildable(before, after);
}

/** Two ways to put a trouble right by giving a little of one thing or of another. */
export function waysFor(design: PhoneDesign, { kind }: Found, seed: number): Way[] {
  const was = foundIn(design, seed);
  const enough = (row: Row) =>
    row.find((way) => way && cures(design, way.change(design), kind.id, was, seed)) ?? null;
  const ways: Way[] = [];
  for (const row of kind.tries(design, factsOf(design))) {
    const way = enough(row);
    if (way && !ways.some((w) => w.gives === way.gives)) ways.push(way);
    if (ways.length === 2) break;
  }
  return ways;
}

/**
 * The trouble of a prototype: the worst there is, but not the kind that the last phone had while another is
 * nearly as bad. A question needs three answers, so what has no two ways out is not asked about.
 */
export function troubleOf(design: PhoneDesign, seed: number, last?: TroubleId) {
  const broken = foundIn(design, seed)
    .filter(isBroken)
    .sort((a, b) => badness(b) - badness(a));
  const near = broken.filter((t) => badness(t) >= NEARLY * badness(broken[0]!));
  const first = near.find(({ kind }) => kind.id !== last);
  for (const found of new Set([...(first ? [first] : []), ...broken])) {
    const ways = waysFor(design, found, seed);
    if (ways.length === 2) return { found, ways };
  }
  return null;
}
