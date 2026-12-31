import { rivals, type Rival } from '../design/presets';
import { fitFor } from '../design/suits';
import type { BuyerId, PhoneDesign } from '../design/types';
import { dayOf } from './calendar';
import { soldIn } from './price/rivals';
import { hundredth, within } from './rounding';
import type { Business } from './types';

/**
 * Phones of other makers come out on their days, whatever anybody else has planned. For eight weeks a new one is
 * what people talk about, and takes buyers from the others that suit them as well.
 */
const TALKED_OF = 8;
/** Share of a week's buyers that a new phone takes when it suits them just as well. */
const TAKES = 0.35;
const BY_FIT = 0.2;
const MOST = 0.5;
/** Below this Fit nobody of the group looks at it. */
const SUITS = 1.2;
/** Days in which shops and papers know that something is coming. */
export const HEARD = 60;

/** A new phone of a rival, as it bears on one of ours. */
export interface Newcomer {
  rival: Rival;
  /** The day it comes, counted from the opening of the company. */
  day: number;
  /** The week of our sale in which it comes. 0 and less is before it. */
  week: number;
  /** Share of the buyers it takes in its first week. */
  takes: number;
}

type Clock = Pick<Business, 'opened'>;
const cameOn = ({ design }: Rival, { opened }: Clock) =>
  dayOf(opened, { year: design.year, on: design.day });

/** Everything that rivals bring out from a day on, for so many days. */
export const comingFrom = (clock: Clock, from: number, days: number) =>
  rivals
    .map((rival) => ({ rival, day: cameOn(rival, clock) }))
    .filter(({ day }) => day > from && day <= from + days);

/**
 * The new phones that everybody has heard of by now, the next one first. They mean nothing to a company until its
 * first phone is out, so until then nobody mentions them.
 */
export const heardOf = ({
  opened,
  day,
  products,
}: Pick<Business, 'opened' | 'day' | 'products'>) =>
  products.length ? comingFrom({ opened }, day, HEARD) : [];

/**
 * The new phones that a sale meets, from eight weeks before its launch to its last week. The first phone of a
 * company meets none: a new name is news itself.
 */
export function newcomersFor(
  design: PhoneDesign,
  group: BuyerId,
  { opened, products }: Pick<Business, 'opened' | 'products'>,
  launch: number,
  weeks: number,
): Newcomer[] {
  if (!products.some((p) => p.launched < launch)) return [];
  const ours = fitFor(design, group).exact;
  return comingFrom({ opened }, launch - TALKED_OF * 7, (TALKED_OF + weeks) * 7).flatMap(
    ({ rival, day }) => {
      const fit = fitFor(soldIn(rival, design.year).now, group).exact;
      const takes = hundredth(within(TAKES + BY_FIT * (fit - ours), 0, MOST));
      if (fit < SUITS || !takes) return [];
      return [{ rival, day, week: Math.floor((day - launch) / 7) + 1, takes }];
    },
  );
}

/** What is left of each week of a sale, beside all those. Undefined where nothing is taken. */
export function paceOf(newcomers: readonly Newcomer[], weeks: number): number[] | undefined {
  if (!newcomers.length) return undefined;
  return Array.from({ length: weeks }, (_, i) =>
    hundredth(
      newcomers.reduce((left, { week, takes }) => {
        const age = i + 1 - week;
        return age < 0 || age >= TALKED_OF ? left : left * (1 - takes * (1 - age / TALKED_OF));
      }, 1),
    ),
  );
}
