import type { PhoneDesign } from '../../design/types';
import { yearToday } from '../calendar';
import { priceOf } from '../level';
import { payFor, spendable } from '../money';
import type { Business, Cents, Job, Project } from '../types';
import { type Found, tryOut, trialsOf } from './own';
import {
  bendLimit,
  climateLimits,
  fallLimit,
  plugsOf,
  type Side,
  waterLimit,
  wearLimit,
  type WeakPlace,
} from './limits';
import type { ClaimKind, Seen } from './types';

/** What the player dials before letting go. */
export type RigSetting =
  | { test: 'drop'; metres: number; side: Side }
  | { test: 'water'; metres: number; minutes: number }
  | { test: 'bend'; kilograms: number }
  | { test: 'climate'; degrees: number }
  /** Thousands of times that the plug goes in and out. */
  | { test: 'wear'; thousands: number };

export interface RigResult {
  /** It works as before. */
  held: boolean;
  /** What gave way, or what would have been the first to. */
  place: WeakPlace;
  /** The amount at which it does. */
  limit: number;
  /** The amount that was dialled over that limit: 1 is just as much as it takes. */
  strain: number;
}

const against = (amount: number, most: number, place: WeakPlace): RigResult => ({
  held: amount <= most + 1e-6,
  place,
  limit: most,
  strain: amount / Math.max(most, 0.001),
});

/** What happens to a prototype on the rig. The same setting always ends the same. */
export function onTheRig(design: PhoneDesign, seed: number, setting: RigSetting): RigResult {
  switch (setting.test) {
    case 'drop': {
      const { most, first } = fallLimit(design, seed, setting.side);
      return against(setting.metres, most, first);
    }
    case 'water': {
      const { most, first } = waterLimit(design, setting.metres);
      return against(setting.minutes, most, first);
    }
    case 'bend': {
      const { most, first } = bendLimit(design);
      return against(setting.kilograms, Math.round(most), first);
    }
    case 'climate': {
      const { cold, hot } = climateLimits(design);
      const { degrees } = setting;
      const ROOM = 20;
      const { most, first } = degrees < ROOM ? cold : hot;
      return against(Math.abs(degrees - ROOM), Math.abs(most - ROOM), first);
    }
    case 'wear': {
      const { most, first } = wearLimit(design);
      return against(setting.thousands, most, first);
    }
  }
}

/** What a test says about a claim on the box, if it says anything. */
function bears(
  design: PhoneDesign,
  setting: RigSetting,
  { held }: RigResult,
): { kind: ClaimKind; value: number; held: boolean } | null {
  switch (setting.test) {
    case 'drop':
      // Stone meets a corner sooner or later, so a soft landing proves nothing.
      return setting.side === 'corner' || !held
        ? { kind: 'fall', value: setting.metres, held }
        : null;
    case 'water': {
      // The box speaks of one metre. Deeper is harder, so it counts where it held.
      if (setting.metres === 1 || (setting.metres > 1 && held))
        return { kind: 'water', value: setting.minutes, held };
      return null;
    }
    case 'wear': {
      const fits = setting.thousands <= plugsOf(design);
      return design.details.port === 'none'
        ? null
        : { kind: 'plugs', value: setting.thousands, held: fits };
    }
    default:
      return null;
  }
}

/** Adds what was seen to what was known: the most it held, and the least at which it gave way. */
export function withShown(
  project: Project,
  kind: ClaimKind,
  value: number,
  held: boolean,
): Project {
  const trials = trialsOf(project);
  const { held: most, gave: least } = trials.shown[kind] ?? {};
  const next: Seen = held
    ? { held: Math.max(most ?? 0, value), ...(least !== undefined && { gave: least }) }
    : { ...(most !== undefined && { held: most }), gave: Math.min(least ?? Infinity, value) };
  return { ...project, trials: { ...trials, shown: { ...trials.shown, [kind]: next } } };
}

/** A prototype is built by hand, and none comes back from the rig as it was. */
export const prototypePrice = (project: Pick<Project, 'year'>): Cents =>
  priceOf('proto', project.year);

/**
 * The rig is there from the first round of the lab until the phones are ordered. Later it could
 * change nothing any more.
 */
export const rigOpen = (project: Project | null | undefined): project is Project =>
  !!project && project.rounds > 0 && !project.order;

/** Breaks a prototype, or tries to. Null where there is none, or no money for it. */
export function breakOne(job: Job, setting: RigSetting) {
  const { business, project, design } = job;
  const price = prototypePrice(project);
  if (!rigOpen(project) || price > spendable(business, yearToday(business))) return null;
  const result = onTheRig(design, business.seed, setting);
  const says = bears(design, setting, result);
  const paid = payFor(business, { rig: -price });
  const next = says ? withShown(paid.project!, says.kind, says.value, says.held) : paid.project!;
  return { business: { ...paid, project: next }, result };
}

/** What a test on the rig came to: the prototype, and the bug it shook out if one was looked for. */
export interface RigRun {
  result: RigResult;
  /** Null when no try of one's own was left for this side: then it only proves something. */
  found: Found | null;
}
/** A whole test on the rig in one go: paid, written down, counted as a try, and its bug mended. */
export function runRig(job: Job, setting: RigSetting): (RigRun & { business: Business }) | null {
  const broken = breakOne(job, setting);
  if (!broken) return null;
  const { business, result } = broken;
  const tried = tryOut({ ...job, business, project: business.project! }, setting.test);
  if (!tried) return { business, result, found: null };
  return { business: { ...business, project: tried.project }, result, found: tried.found };
}
