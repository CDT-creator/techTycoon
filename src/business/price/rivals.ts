import type { Shelves } from '../../design/days';
import type { Rival } from '../../design/presets';
import { rivalsOn } from '../../design/shops';
import { fitFor } from '../../design/suits';
import type { BuyerId, Company, PhoneDesign } from '../../design/types';
import { fairFor } from './fair';

/** What a maker asks above or below the fair price, by its character. */
const NERVE: Record<string, number> = {
  Castellan: 0.06,
  Ottoline: 0.05,
  Lenswright: 0.02,
  Halvard: 0,
  Cinderblock: -0.03,
  Kumquat: -0.06,
};
/** Prices in a shop end in 0 or 5. */
const STEP = 5;

export interface OnSale {
  company: Company;
  /** The phone as it was made. */
  design: PhoneDesign;
  /** The same phone seen with the eyes of this year: what was new then is ordinary now. */
  now: PhoneDesign;
  price: number;
}
const asked = new Map<string, OnSale>();

/** A phone as it is sold in a year, which is the same on every day of it. */
export function soldIn({ company, design }: Rival, year: number): OnSale {
  const key = `${design.id} ${year}`;
  const known = asked.get(key);
  if (known) return known;
  const now = { ...design, year };
  const price = fairFor(now, design.aim).price * (1 + (NERVE[company.name] ?? 0));
  const sale = { company, design, now, price: Math.round(price / STEP) * STEP };
  asked.set(key, sale);
  return sale;
}

/** The phones of other makers that stand in the shops on a day, or in a year, the cheapest first. */
export const rivalsOnSale = (shop: Shelves): OnSale[] =>
  rivalsOn(shop)
    .map((rival) => soldIn(rival, shop.year))
    .sort((a, b) => a.price - b.price);

/** A rival as one group sees it. */
export interface Neighbour extends OnSale {
  fit: number;
  /** What the group would find fair for it. */
  fair: number;
}
export const neighboursFor = (group: BuyerId, shop: Shelves): Neighbour[] =>
  rivalsOnSale(shop).map((rival) => ({
    ...rival,
    fit: fitFor(rival.now, group).value,
    fair: fairFor(rival.now, group).price,
  }));

/** The two rivals whose Fit lies nearest below and above. At the end of the shelf one is missing. */
export function besides(list: Neighbour[], fit: number) {
  const nearest = (side: Neighbour[]) =>
    side.reduce<Neighbour | undefined>(
      (best, n) => (best && Math.abs(best.fit - fit) <= Math.abs(n.fit - fit) ? best : n),
      undefined,
    );
  return {
    below: nearest(list.filter((n) => n.fit <= fit)),
    above: nearest(list.filter((n) => n.fit > fit)),
  };
}
