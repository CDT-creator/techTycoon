import { buyers, fitOf } from '../../../design/buyers';
import type { ScoreId } from '../../../design/engineering';
import type { BuyerId, PhoneDesign, Unlock } from '../../../design/types';
import { figuresOf } from '../../design/figures';

/** What a feature takes from the phone. */
export interface Draw {
  /** Cubic centimetres inside. */
  space: number;
  /** Dollars for each phone. */
  cost: number;
  /** Millimetres the body has to grow before it fits, 0 if it does. */
  thicker: number;
  /** Days of development. */
  days: number;
  /** Share of phones that come back because of it. */
  faults: number;
}
export function drawOf(without: PhoneDesign, having: PhoneDesign): Draw {
  const [a, b] = [figuresOf(without), figuresOf(having)];
  return {
    space: b.space.used - a.space.used,
    cost: b.cost.total - a.cost.total,
    thicker: Math.max(0, b.thinnest - having.body.thickness),
    days: b.work.days - a.work.days,
    faults: b.work.faults - a.work.faults,
  };
}

const scoresOf = (d: PhoneDesign) =>
  Object.fromEntries(
    Object.entries(figuresOf(d).scores).map(([id, { value }]) => [id, value]),
  ) as Record<ScoreId, number>;

/** Fit before it is rounded for show, so that small gains can be seen. */
const fitting = (d: PhoneDesign, id: BuyerId) =>
  fitOf(scoresOf(d), id, d.year, figuresOf(d).tastes[id]).exact;

/** "+8 days, some risk": what a feature asks of the engineers, and how often it will come back broken. */
export function workIn({ days, faults }: Pick<Draw, 'days' | 'faults'>): string[] {
  if (days <= 0) return [];
  const risk = faults < 0.0015 ? 'hardly any' : faults < 0.006 ? 'a little' : 'some';
  return [`+${days} day${days > 1 ? 's' : ''}`, `${risk} risk`];
}

/** How much better a phone suits each group of buyers than another one does, in points of Fit. */
export const gainsOf = (before: PhoneDesign, after: PhoneDesign) =>
  buyers.map((buyer) => ({
    buyer,
    gain: fitting(after, buyer.id) - fitting(before, buyer.id),
  }));

/** From picking it up to using it, in seconds. A code is four digits and a sigh. */
export const secondsToOpen: Record<Unlock, number> = {
  pin: 3,
  home: 0.8,
  rear: 0.5,
  side: 0.5,
  underScreen: 0.7,
  face: 0.8,
  faceAndUnder: 0.6,
};
export const LOOKS_A_DAY = 80;

/** A day of opening the phone, in words. */
export function timeSpent(unlock: Unlock): string {
  const seconds = secondsToOpen[unlock] * LOOKS_A_DAY;
  return seconds < 100 ? `${Math.round(seconds)} seconds` : `${Math.round(seconds / 60)} minutes`;
}
