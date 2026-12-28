import { bugRows } from '../bugs';
import type { Business, Product, Project } from '../types';
import { CLAIM_KINDS, claimDial, MOST_CLAIMS } from './claims/kinds';
import { TRIALS } from './sides';
import type { Claim, ClaimKind, Doubted, Hurt, PrintedClaim, Seen } from './types';

/**
 * Reads what a save holds of the player's own tests and of the lines on a box. What makes no sense is
 * left out: a phone without claims is an honest one, and a sale without a doubt is an ordinary sale.
 */
type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const between = (v: unknown, usual: number, min: number, max: number) =>
  isNumber(v) ? Math.min(max, Math.max(min, v)) : usual;
const oneOf = <T>(v: unknown, all: readonly T[]): T | null =>
  all.includes(v as T) ? (v as T) : null;

/** The lines of a box, up to three, one of each kind, on the dial of their year. */
export function readClaims(raw: unknown, year: number): Claim[] {
  const all = list(raw).flatMap((c): Claim[] => {
    const kind = isObject(c) && oneOf(c.kind, CLAIM_KINDS);
    if (!kind || !isNumber(c.value)) return [];
    const { min, max } = claimDial(kind, year);
    return [{ kind, value: Number(between(c.value, min, min, max).toFixed(1)) }];
  });
  return all.filter((c, i) => all.findIndex((o) => o.kind === c.kind) === i).slice(0, MOST_CLAIMS);
}

function shownIn(raw: unknown): Partial<Record<ClaimKind, Seen>> {
  if (!isObject(raw)) return {};
  return Object.fromEntries(
    CLAIM_KINDS.flatMap((kind) => {
      const seen = raw[kind];
      if (!isObject(seen)) return [];
      const { held, gave } = seen;
      return [[kind, { ...(isNumber(held) && { held }), ...(isNumber(gave) && { gave }) }]];
    }),
  );
}

export function trialsIn(raw: unknown): Pick<Project, 'trials'> {
  if (!isObject(raw)) return {};
  const bugs = new Set(bugRows.map(([id]) => id));
  const done = TRIALS.filter((id) => list(raw.done).includes(id));
  return {
    trials: {
      round: between(raw.round, 0, 0, 3),
      done,
      finds: between(raw.finds, 0, 0, done.length),
      found: list(raw.found).filter((id): id is string => typeof id === 'string' && bugs.has(id)),
      shown: shownIn(raw.shown),
    },
  };
}

function doubtedIn(raw: unknown, printed: PrintedClaim[]): Doubted | null {
  if (!isObject(raw)) return null;
  const claim = printed.find((c) => c.kind === raw.kind);
  if (!claim) return null;
  const reply = oneOf(raw.reply, ['own', 'silent', 'insist'] as const);
  return { kind: claim.kind, week: between(raw.week, 0, 0, 24), reply };
}

function hurtIn(raw: unknown): Hurt | null {
  if (!isObject(raw)) return null;
  const whole = (v: unknown, min = 0) => Math.round(between(v, 0, min, 1e9));
  return {
    after: whole(raw.after),
    keep: between(raw.keep, 1, 0, 1),
    fades: between(raw.fades, 1, 0, 1),
    back: whole(raw.back),
    mended: whole(raw.mended),
    fans: whole(raw.fans, -1e9),
  };
}

export function claimsIn(raw: Raw): Pick<Product, 'claims' | 'mistrust' | 'hurt'> {
  const { claims, mistrust } = raw;
  const watched = isNumber(mistrust) && { mistrust: between(mistrust, 0, 0, 2) };
  if (!isObject(claims)) return { ...watched };
  const year = isNumber(raw.year) ? raw.year : 0;
  const saved = list(claims.printed);
  const printed = readClaims(saved, year).map((claim): PrintedClaim => {
    const was = saved.find((c) => isObject(c) && c.kind === claim.kind) as Raw;
    return { ...claim, proof: oneOf(was.proof, ['proved', 'guess', 'untrue'] as const) ?? 'guess' };
  });
  if (!printed.length) return { ...watched };
  const doubted = doubtedIn(claims.doubted, printed);
  const hurt = doubted && hurtIn(raw.hurt);
  return {
    ...watched,
    ...(hurt && { hurt }),
    claims: {
      printed,
      gain: between(claims.gain, 0, 0, 1),
      repeated: oneOf(claims.repeated, CLAIM_KINDS),
      doubted,
    },
  };
}

export function mistrustIn(raw: unknown): Pick<Business, 'mistrust'> {
  if (!isObject(raw)) return {};
  const launches = Math.round(between(raw.launches, 0, 0, 2));
  return launches ? { mistrust: { launches, weight: between(raw.weight, 1, 0, 2) } } : {};
}
