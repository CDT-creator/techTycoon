/**
 * How a game is written down. Every record carries a checksum, so a damaged one is
 * noticed, and a short history, so two versions of one company can be told apart:
 * did one grow out of the other, or were both changed?
 */
import { isObject } from './save';
import type { CopyInfo } from './types';

/** Where a saved game stands in its history. */
export interface Mark {
  /** Goes up with every save of a slot, on whichever device. */
  rev: number;
  /** The visit that saved it: one opening of the page. */
  visit: string;
  at: number;
  /** The last save of every earlier visit this one grew out of. */
  seen: Record<string, number>;
}

/** What is written in front of the game of a slot. */
export interface Head extends Mark {
  /** Copies up to this `order` belonged to a company that was removed. */
  cleared: number;
  /** Named copies the player deleted, so that another device does not bring them back. */
  dropped: string[];
}

/** What is written in front of a copy. */
export interface CopyHead extends Omit<CopyInfo, 'damaged'> {
  /** Counts up with every copy made in a slot. Clocks can be wrong, this cannot. */
  order: number;
  /** The save it is a copy of. */
  of: Head;
}

/** Visits remembered. Older ones only matter to a device that was away for longer. */
const VISITS = 50;
const DROPPED = 40;

/** The mark of a new save that takes the place of all its `parents`. */
export function follow(visit: string, at: number, parents: Mark[]): Mark {
  const seen = new Map<string, number>();
  for (const p of parents)
    for (const [v, rev] of [...Object.entries(p.seen), [p.visit, p.rev] as const])
      seen.set(v, Math.max(seen.get(v) ?? 0, rev));
  seen.delete(visit);
  const latest = [...seen].sort((a, b) => b[1] - a[1]).slice(0, VISITS);
  const rev = 1 + Math.max(0, ...parents.map((p) => p.rev));
  return { rev, visit, at, seen: Object.fromEntries(latest) };
}

/** Whether `later` already has everything that is in `earlier`. */
export const includes = (later: Mark, earlier: Mark) =>
  (later.visit === earlier.visit ? later.rev : (later.seen[earlier.visit] ?? 0)) >= earlier.rev;

/**
 * `ours` and `theirs` name the one that is ahead. `both` were changed since they
 * parted. `strangers` never had anything in common: they are two companies.
 */
export function compare(
  ours: Mark,
  theirs: Mark,
): 'same' | 'ours' | 'theirs' | 'both' | 'strangers' {
  const ahead = includes(ours, theirs);
  const behind = includes(theirs, ours);
  if (ahead && behind) return 'same';
  if (ahead) return 'ours';
  if (behind) return 'theirs';
  const known = new Set([ours.visit, ...Object.keys(ours.seen)]);
  return [theirs.visit, ...Object.keys(theirs.seen)].some((v) => known.has(v))
    ? 'both'
    : 'strangers';
}

/** Both sides' deleted copies stay deleted. */
export const allDropped = (heads: Head[]) =>
  [...new Set(heads.flatMap((h) => h.dropped))].slice(-DROPPED);

/** One text: a checksum on the first line, the head on the second, the game on the third. */
export function seal(head: Head | CopyHead | { at: number }, body: unknown): string {
  const text = `${JSON.stringify(head)}\n${JSON.stringify(body)}`;
  return `${checksum(text)}\n${text}`;
}

/** The two parts again. Null when a single letter is not what it was. */
export function unseal(sealed: string | null): { head: unknown; body: string } | null {
  if (!sealed) return null;
  const first = sealed.indexOf('\n');
  const text = sealed.slice(first + 1);
  if (first < 0 || sealed.slice(0, first) !== checksum(text)) return null;
  const second = text.indexOf('\n');
  const head = parse(text.slice(0, second));
  return second < 0 || !isObject(head) ? null : { head, body: text.slice(second + 1) };
}

/** The number of a record that cannot be trusted any more, if that much can be read. */
export const revOfDamaged = (sealed: string): number | null => {
  const found = /^[^\n]*\n\{"rev":(\d+),/.exec(sealed);
  return found ? Number(found[1]) : null;
};

export function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const isRev = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

export function readHead(raw: unknown): Head | null {
  if (!isObject(raw) || !isRev(raw.rev) || typeof raw.visit !== 'string') return null;
  const seen = Object.entries(isObject(raw.seen) ? raw.seen : {}).filter((e) => isRev(e[1]));
  const dropped = Array.isArray(raw.dropped) ? raw.dropped : [];
  return {
    rev: raw.rev,
    visit: raw.visit,
    at: typeof raw.at === 'number' ? raw.at : 0,
    seen: Object.fromEntries(seen) as Record<string, number>,
    cleared: isRev(raw.cleared) ? raw.cleared : 0,
    dropped: dropped.filter((id) => typeof id === 'string'),
  };
}

export function readCopyHead(raw: unknown): CopyHead | null {
  const of = isObject(raw) && readHead(raw.of);
  if (!of || !isRev(raw.order) || typeof raw.id !== 'string') return null;
  const { id, order, name, at, phones } = raw;
  return {
    id,
    order,
    of,
    kind: raw.kind === 'named' ? 'named' : 'auto',
    name: typeof name === 'string' ? name : '',
    at: typeof at === 'number' ? at : 0,
    phones: typeof phones === 'number' ? phones : 0,
  };
}

/** 53 bits, which is plenty to notice damage, and quick enough to run on every save. */
function checksum(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
