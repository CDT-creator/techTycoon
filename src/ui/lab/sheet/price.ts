import { type Market, marketOf } from '../../../design/buyers';
import { LEAST_MARKUP } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { money } from '../../kit';
import { called, capital, dollars } from './people';

/** A sensible phone sells at this many times what it costs to make. */
export const MARKUP: [low: number, high: number] = [LEAST_MARKUP, 2.3];

export interface Pricing {
  cost: number;
  /** What it would sell for with a sensible margin. */
  sensible: [low: number, high: number];
  /** What the group it is aimed at usually pays. */
  usual: Market['price'];
  /** Where the two meet, or null. */
  room: [low: number, high: number] | null;
  /** Too dear for its buyers, cheaper than they expect, or neither. */
  verdict: 'dear' | 'cheap' | 'right';
}

/** What the cost of a phone means for the price in the shop. */
export function pricingOf(design: PhoneDesign): Pricing {
  const cost = figuresOf(design).cost.total;
  const sensible: Pricing['sensible'] = [cost * MARKUP[0], cost * MARKUP[1]];
  const usual = marketOf(design.aim, design.year).price;
  const low = Math.max(sensible[0], usual[0]);
  const high = Math.min(sensible[1], usual[1]);
  return {
    cost,
    sensible,
    usual,
    room: low <= high ? [low, high] : null,
    verdict: sensible[0] > usual[1] ? 'dear' : sensible[1] < usual[0] ? 'cheap' : 'right',
  };
}

/** The same in a sentence or two, with a way out when the phone is too dear. */
export function adviceOn({ aim, year }: PhoneDesign, pricing: Pricing): string {
  const { verdict, cost, sensible, usual, room } = pricing;
  const people = capital(called(aim));
  if (room)
    return `Anything from ${dollars(room[0])} to ${dollars(room[1])} leaves a sound margin and is what ${called(aim)} pay in ${year}.`;
  if (verdict === 'dear')
    return `${people} stop at ${dollars(usual[1])}, and a sound margin starts at ${dollars(sensible[0])}. Take ${money(cost - usual[1] / MARKUP[0])} out of the cost, or aim at people who pay more.`;
  return `${people} pay ${dollars(usual[0])} and up, so there is money to spare. A better part somewhere would not hurt the margin.`;
}
