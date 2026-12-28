import { FIRST_YEAR } from './years';

/**
 * Things arrive on their day, as they did in the world. This is the only place where a day of the
 * calendar meets a phone: `isOut` answers wherever somebody asks whether a phone can have something.
 *
 * What buyers want, what is usual and what a part costs go by the year alone, and change on
 * 1 January.
 */

/** A day within a year as "MM-DD", so the days of one year compare as words do. */
export type Day = string;
export const FIRST_DAY: Day = '01-01';
export const LAST_DAY: Day = '12-31';
/** Whether something out of a save can be read as a day. */
export const isDay = (v: unknown): v is Day =>
  typeof v === 'string' && /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);

/** Something that can be had from a day on: a part, a finish, the phone of a rival. */
export interface Arriving {
  year: number;
  /** The day within its year. Without one it is there on 1 January. */
  on?: Day;
  /** Its name among all parts, such as "lenses/peri8". */
  key?: string;
}

/** What a phone is drawn from. Every phone is its own shelves, so pass the design. */
export interface Shelves {
  year: number;
  /** The day of the calendar whose shelves these are. Without one the whole year is open. */
  day?: Day;
  /** Parts its company has before the shops do, by their keys. */
  own?: string[];
}

/** Whether something was there on the first morning of the game. */
const fromTheStart = ({ year, on = FIRST_DAY }: Arriving) =>
  year < FIRST_YEAR || (year === FIRST_YEAR && on === FIRST_DAY);

/** Whether a phone can have something: it is on the shelves the phone is drawn from. */
export function isOut(it: Arriving, { year, day = LAST_DAY, own }: Shelves): boolean {
  if (own && it.key && own.includes(it.key)) return true;
  // A phone from before the game is made of what lay on the shelves when it began.
  if (year < FIRST_YEAR) return fromTheStart(it);
  return it.year < year || (it.year === year && (it.on ?? FIRST_DAY) <= day);
}

/** The first of some options that a phone can have. The last one has to be there from the start. */
export const firstOut = <Id extends string>(
  list: readonly (Arriving & { id: string })[],
  ids: readonly Id[],
  shelves: Shelves,
): Id => ids.find((id) => list.some((o) => o.id === id && isOut(o, shelves))) ?? ids.at(-1)!;

/**
 * Whether hardly anybody has used it: it came within the twelve months before the day, or in the
 * very year where there is no day. What lay there when the game began was not new even then.
 */
export function isNew(it: Arriving, { year, day }: Shelves): boolean {
  if (fromTheStart(it)) return false;
  return it.year >= year || (!!day && it.year === year - 1 && (it.on ?? FIRST_DAY) > day);
}

/** The day of an arrival as one number that grows with time: 20090701. */
export const dayNumber = ({ year, on = FIRST_DAY }: Arriving) =>
  year * 10_000 + Number(on.replace('-', ''));
/** Oldest first. */
export const byArrival = (a: Arriving, b: Arriving) => dayNumber(a) - dayNumber(b);
export const newestFirst = (a: Arriving, b: Arriving) => byArrival(b, a);

/** A year, or a day in it as "2009-07-01": how the tables of parts write it. */
export type When = number | `${number}-${string}`;
export function arriving(when: When): Pick<Arriving, 'year' | 'on'> {
  if (typeof when === 'number') return { year: when };
  return { year: Number(when.slice(0, 4)), on: when.slice(5) };
}
