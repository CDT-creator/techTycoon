import { totalOf } from '../money';
import { cents, whole } from '../rounding';
import type { Hurt } from '../trials/types';
import type { Cents, Deal, Sums, Tally } from '../types';

/** Every week sells this much of the week before. */
const KEEPS = 0.85;
/** A phone stays on the shelf for sixteen weeks. From a score of 8 it is worth eight more. */
const WEEKS = { usual: 16, long: 24, from: 8 };
/** What shops keep of every phone. */
const SHOPS = 0.2;
/** What is left of the cost of a phone when it is sold off. */
const CLEARED = 0.4;
/** Mending one phone, as a share of what it costs to make. */
const MENDING = 0.3;
/** A phone in a warehouse for a week. */
export const STORAGE: Cents = 30;
/** A second order costs more, because the line has to be started for it. */
const REORDER = 1.05;

/** Amounts for one phone, in whole cents. */
export interface Each {
  /** What the company receives for one that is sold. */
  received: Cents;
  /** Received less what it cost to make. */
  margin: Cents;
  /** For one that is sold off at the end. */
  cleared: Cents;
  /** Lost on one that comes back: the money returned, less what it still fetches. */
  returned: Cents;
  repaired: Cents;
  /** What one costs in a second order. */
  reordered: Cents;
}
export function eachOf({ price, unitCost }: Pick<Deal, 'price' | 'unitCost'>): Each {
  const received = whole(cents(price) * (1 - SHOPS));
  const cleared = whole(unitCost * CLEARED);
  return {
    received,
    margin: received - unitCost,
    cleared,
    returned: Math.max(0, received - cleared),
    repaired: whole(unitCost * MENDING),
    reordered: whole(unitCost * REORDER),
  };
}

export const weeksFor = (score: number) => (score >= WEEKS.from ? WEEKS.long : WEEKS.usual);

/** The share of the first of sixteen weeks. */
const FIRST = (1 - KEEPS) / (1 - KEEPS ** WEEKS.usual);
/** What one week has of the phones that are wanted in sixteen. */
export const shareOf = (week: number) => FIRST * KEEPS ** (week - 1);
type Wanted = Pick<Deal, 'demand' | 'score' | 'pace' | 'hurt'>;
/** From this score on a phone sells for longer. */
export const LONG_FROM = WEEKS.from;
/** Phones wanted over the whole shelf life, if no rival brings out anything. A long one adds six in a hundred. */
const undisturbed = ({ demand, score }: Pick<Wanted, 'demand' | 'score'>): number =>
  whole((demand * (1 - KEEPS ** weeksFor(score))) / (1 - KEEPS ** WEEKS.usual));
/** The same with every new phone of a rival counted in. */
export function wantedInAll({ demand, score, pace }: Omit<Wanted, 'hurt'>): number {
  if (!pace) return undisturbed({ demand, score });
  let sum = 0;
  for (let week = 1; week <= weeksFor(score); week++)
    sum += wantedIn(week, { demand, score, pace });
  return sum;
}
/** Phones wanted in one week. Weeks count from 1. */
export function wantedIn(week: number, { demand, score, pace, hurt }: Wanted): number {
  const weeks = weeksFor(score);
  const all = undisturbed({ demand, score });
  let before = 0;
  for (let w = 1; w < week; w++) before += Math.min(all - before, whole(demand * shareOf(w)));
  // The last week takes what rounding has left over, so that all of them add up.
  const alone =
    week === weeks ? all - before : Math.min(all - before, whole(demand * shareOf(week)));
  const usual = pace ? whole(alone * (pace[week - 1] ?? 1)) : alone;
  if (!hurt || week <= hurt.after) return usual;
  return whole(usual * hurt.keep * hurt.fades ** (week - hurt.after - 1));
}

/** Share of the phones sold that come back in the first month: 3% for each point below 6. */
const returnRate = (score: number) => 0.03 * Math.max(0, 6 - score);
/**
 * Share that has to be mended. A reliable phone has two in a hundred, and what its features add or
 * save comes on top. Some phones always come back.
 */
const repairRate = ({ reliability, wear }: Pick<Deal, 'reliability' | 'wear'>) =>
  Math.max(0.01, 0.02 + 0.05 * (2 - reliability) + wear);
/** Fans won for each phone sold: 3% for every point above 4, and lost below it. */
const fanRate = (score: number) => 0.03 * (score - 4);

export const newTally = (stock: number): Tally => ({
  weeks: [],
  stock,
  missed: 0,
  returned: 0,
  repaired: 0,
  fans: 0,
});
export const soldBy = ({ weeks }: Tally) => weeks.reduce((sum, n) => sum + n, 0);

export interface Week {
  tally: Tally;
  sums: Sums;
}
/**
 * One more week of sales. What comes back, what is mended and who becomes a fan is counted on
 * everything sold so far, less what was counted before, so that the end is right to the last
 * phone however the weeks were rounded.
 */
export function sellWeek(deal: Deal, before: Tally): Week {
  const each = eachOf(deal);
  const wanted = wantedIn(before.weeks.length + 1, deal);
  const sold = Math.min(wanted, before.stock);
  const stock = before.stock - sold;
  const all = soldBy(before) + sold;
  const { hurt } = deal;
  const returned = whole(all * returnRate(deal.score)) + (hurt?.back ?? 0);
  const repaired = whole(all * repairRate(deal)) + (hurt?.mended ?? 0);
  return {
    tally: {
      weeks: [...before.weeks, sold],
      stock,
      missed: before.missed + wanted - sold,
      returned,
      repaired,
      fans: whole(all * fanRate(deal.score)) - (hurt?.fans ?? 0),
    },
    sums: {
      sales: sold * each.received,
      storage: -stock * STORAGE,
      returns: -(returned - before.returned) * each.returned,
      repairs: -(repaired - before.repaired) * each.repaired,
    },
  };
}

/**
 * What a doubt does among those who have the phone already: it is settled on the day of the answer, so that
 * ending the sale the same evening saves nothing. The weeks after it count on from here.
 */
export function settledAtOnce(deal: Deal, before: Tally, { back, mended, fans }: Hurt): Week {
  const each = eachOf(deal);
  return {
    tally: {
      ...before,
      returned: before.returned + back,
      repaired: before.repaired + mended,
      fans: before.fans - fans,
    },
    sums: { returns: -back * each.returned, repairs: -mended * each.repaired },
  };
}

/**
 * Phones after which a sale has earned back `due`, with the storage, repairs and returns of the weeks until
 * then counted in. Null when its buyers never bring that much.
 */
export function evenAfter(deal: Deal, units: number, due: Cents): number | null {
  const { received } = eachOf(deal);
  let tally = newTally(units);
  let open = due;
  for (let week = 0; week < weeksFor(deal.score); week++) {
    const { tally: after, sums } = sellWeek(deal, tally);
    const came = totalOf(sums);
    const running = after.weeks.at(-1)! * received - came;
    if (came >= open) return soldBy(tally) + Math.ceil(Math.max(0, open + running) / received);
    open -= came;
    tally = after;
  }
  return null;
}

/** How it would all end, from here to the last week, with nothing more ordered. */
export interface Ending {
  sold: number;
  left: number;
  missed: number;
  fans: number;
  /** Money in less every cost of the sale itself. What was paid before launch is not in it. */
  earned: Cents;
}
export function playOut(deal: Deal, from: Tally, weeks = weeksFor(deal.score)): Ending {
  let tally = from;
  let earned = 0;
  for (let week = from.weeks.length; week < weeks; week++) {
    const next = sellWeek(deal, tally);
    tally = next.tally;
    for (const amount of Object.values(next.sums)) earned += amount;
  }
  return {
    sold: soldBy(tally),
    left: tally.stock,
    missed: tally.missed,
    fans: tally.fans,
    earned: earned + tally.stock * eachOf(deal).cleared,
  };
}
