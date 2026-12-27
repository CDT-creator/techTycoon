import type { Amount } from '../../catalog/types';
import type { PhoneDesign } from '../../types';
import type { Klass } from '../usual';

/** A ready-made answer for a whole station: the simple way to design. */
export interface Preset {
  id: string;
  name: string;
  /** One sentence: what you gain and what you give up. */
  blurb: string;
  apply(d: PhoneDesign): PhoneDesign;
}

export type Change = (d: PhoneDesign) => PhoneDesign;
/** An answer before it is made to fit. */
export interface Idea {
  id: string;
  name: string;
  blurb: string;
  change: Change;
}

export const inYear = <T extends { year: number }>(list: T[], year: number) =>
  list.filter((o) => o.year <= year);
export const newest = <T extends { year: number }>(list: T[], year: number): T | undefined =>
  inYear(list, year).reduce<T | undefined>((a, b) => (a && a.year >= b.year ? a : b), undefined);
/** The item with the most of something. */
export const most = <T>(list: T[], size: (item: T) => number): T =>
  list.reduce((a, b) => (size(b) > size(a) ? b : a));
export const highest = (list: Amount[], year: number, atMost = Infinity) =>
  Math.max(
    ...inYear(list, year)
      .map((a) => a.value)
      .filter((v) => v <= atMost),
  );
export const small = (name: string) =>
  /^[A-Z][A-Z0-9]/.test(name) ? name : name[0]!.toLowerCase() + name.slice(1);
export const on = (value: number, { min, max, step }: { min: number; max: number; step: number }) =>
  Number(Math.min(max, Math.max(min, Math.round(value / step) * step)).toFixed(2));

export const NAMES: Record<Klass, string> = {
  entry: 'Entry class',
  middle: 'Middle class',
  top: 'Top class',
};

/** 1440 as people read it: "1,440". */
export const counted = (n: number) => n.toLocaleString('en-GB');
export const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);
