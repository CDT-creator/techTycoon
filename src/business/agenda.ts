import type { PhoneDesign } from '../design/types';
import { totalOf } from './money';
import { weeksFor } from './sale/week';
import type { Business, Cents, Job, Product, StopId } from './types';

/** What a phone on the bench is doing, and what comes next. */
export interface Progress {
  /** The stop that is waiting now, or the next one on the way. */
  next: StopId | 'launch';
  /** Days until then. 0 while it waits for an answer. */
  days: number;
  /** Days to the launch. */
  toLaunch: number;
  /** How far along it is, 0 to 1. */
  share: number;
  /** What it has cost so far. */
  spent: Cents;
  /** What stands on the bench: it grows from a bare frame to a phone beside its cartons. */
  shows: 'frame' | 'board' | 'screen' | 'body' | 'boxed';
}
const ORDER: StopId[] = ['prototype', 'lab', 'sample', 'price', 'plan'];

export function progressOf({ business, project }: Pick<Job, 'business' | 'project'>): Progress {
  const { day } = business;
  const { stops, waits, began, order } = project;
  const next = waits ?? ORDER.find((s) => stops[s] > day) ?? 'launch';
  const past = (stop: StopId) => stops[stop] <= day;
  return {
    next,
    days: waits ? 0 : stops[next] - day,
    toLaunch: stops.launch - day,
    share: (day - began) / (stops.launch - began),
    spent: -totalOf(project.sums),
    shows: order
      ? 'boxed'
      : past('sample')
        ? 'body'
        : past('lab')
          ? 'screen'
          : past('prototype')
            ? 'board'
            : 'frame',
  };
}

/** How a phone in the shops is doing, for one line in the garage. */
export interface Pulse {
  /** Weeks sold so far, and weeks it has in all. */
  week: number;
  weeks: number;
  /** Phones sold last week, 0 before the first one is over. */
  last: number;
  stock: number;
  /** Days until the next week is counted. */
  days: number;
  soldOut: boolean;
}
export function pulseOf(product: Product, today: number): Pulse {
  const { weeks, stock } = product.tally;
  return {
    week: weeks.length,
    weeks: weeksFor(product.score),
    last: weeks.at(-1) ?? 0,
    stock,
    days: 7 - ((today - product.launched) % 7),
    soldOut: stock === 0,
  };
}

/** Phones on sale with their designs, the newest first. */
export const onSale = (business: Business, designs: readonly PhoneDesign[]) =>
  business.products
    .filter((p) => p.closed === null)
    .toReversed()
    .flatMap((product) => {
      const design = designs.find((d) => d.id === product.design);
      return design ? [{ product, design }] : [];
    });
