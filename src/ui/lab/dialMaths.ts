import type { Band } from '../../design/market';
import { snapTo } from '../kit/format';

export interface Limits {
  min?: number;
  max?: number;
  step: number;
}
export const heldTo = (value: number, { min = 0, max = 100, step }: Limits) =>
  snapTo(value, min, max, step);

/**
 * How far the ruler runs. The whole range would squeeze this year's phones into
 * a corner of it, so it covers them, the leader and some way beyond. A typed
 * number can still go further.
 */
export function reachOf(value: number, { entry, middle, top, leader }: Band, limits: Limits) {
  const known = [entry, middle, top, leader?.value ?? middle];
  const [low, high] = [Math.min(...known), Math.max(...known)];
  const room = Math.max((high - low) * 0.45, limits.step * 6);
  return [
    heldTo(Math.min(low - room, value), limits),
    heldTo(Math.max(high + room, value), limits),
  ] as const;
}

const MILLIMETRES = 25.4;

/** A figure as it is written, "0.35 in", taken apart so the number can be typed. */
export interface Written {
  unit: string;
  /** From the design's own unit to the one that is shown, and back. */
  shown(value: number): number;
  meant(typed: number): number;
}

export function writtenLike(example: string): Written {
  const unit = example.replace(/^[^\d]*[\d.,\s\u00a0]*/, '');
  if (unit !== 'in') return { unit, shown: (v) => v, meant: (v) => v };
  return {
    unit,
    shown: (v) => Number((v / MILLIMETRES).toFixed(2)),
    meant: (v) => v * MILLIMETRES,
  };
}

/**
 * Reads a number as people type it. Half of Europe writes 8,4 where the other half
 * writes 8.4, and its keyboards offer nothing else. A comma before exactly three
 * digits only makes a large number easier to read.
 */
export function readNumber(text: string): number | null {
  const plain = text.replace(/,(?=\d{3}(?!\d))/g, '').replace(',', '.');
  const number = parseFloat(plain.replace(/[^\d.]/g, ''));
  return Number.isFinite(number) ? number : null;
}

export interface Standing {
  /** This phone is ahead of every rival on sale. */
  first: boolean;
  /** The best rival is not even level with this year's top class. */
  behind: boolean;
}

/** Who is ahead on a dial, seen from this phone. */
export function standingOf(value: number, leader: number, top: number, less = false): Standing {
  const ahead = (a: number, b: number) => (less ? a < b - 1e-9 : a > b + 1e-9);
  return { first: ahead(value, leader), behind: ahead(top, leader) };
}

/** The classes of phone and where they stand. Those that stand together share one line. */
export function classesOf(band: Pick<Band, 'entry' | 'middle' | 'top'>) {
  const names = ['entry', 'middle', 'top'] as const;
  return [...new Set(names.map((n) => band[n]))].map((value) => {
    const here = names.filter((n) => band[n] === value);
    const words = here.length === names.length ? 'every' : here.join(' and ');
    return { value, called: words[0]!.toUpperCase() + words.slice(1) };
  });
}
