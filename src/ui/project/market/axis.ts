import { type CampaignId, type Cents, eachOf, type Plan } from '../../../business';

/** Round ends for a ruler, and how far apart its numbers stand. */
const STEPS = [1, 2, 2.5, 5, 10];

/** The nearest round number that is no smaller: 1, 2, 2.5 or 5 with noughts. */
export function roundUp(n: number): number {
  const size = 10 ** Math.floor(Math.log10(n));
  return STEPS.find((step) => step * size >= n - 1e-9)! * size;
}

/** The ruler of the order: phones along it, and money up the picture that stands on it. */
export interface Axis {
  most: number;
  top: Cents;
  /** Phones from one number on the ruler to the next. */
  every: number;
}

/** How far past the most hopeful forecast an order can be tried, as a multiple of it. */
const BEYOND = 1.35;

/** Numbers on the ruler at most. */
const NUMBERS = 8;

/** The round prices on the ruler of the price: about seven, wherever it begins. */
export function numbersIn(min: number, max: number): number[] {
  const every = roundUp((max - min) / NUMBERS);
  const first = Math.ceil(min / every);
  return Array.from({ length: Math.floor(max / every) - first + 1 }, (_, i) => (first + i) * every);
}

/** The same for every campaign, so that trying one moves the hill and not the ground under it. */
export function axisOf(plan: Plan, units: number): Axis {
  const { campaigns, unitCost, spent } = plan;
  const high = Math.max(...Object.values(campaigns).map((c) => c.phones.high));
  const every = roundUp((high * BEYOND) / NUMBERS);
  const most = Math.ceil(Math.max(high * BEYOND, units * 1.04) / every) * every;
  // The line of what is paid stays in sight up to the largest order on the ruler.
  const paid = unitCost * most + campaigns.large.cost + spent;
  return { most, every, top: Math.max(eachOf(plan).received * high * 1.04, paid * 1.02) };
}

/** What a campaign leaves once it is paid for. */
export const gainOf = ({ campaigns }: Plan, id: CampaignId): Cents =>
  campaigns[id].margin - campaigns[id].cost;
