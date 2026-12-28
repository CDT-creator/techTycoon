import { ON_SALE } from '../../design/market';
import { rivals } from '../../design/presets';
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
const shops = new Map<number, OnSale[]>();

/** The phones of other makers that stand in the shops in a year, the cheapest first. */
export function rivalsOnSale(year: number): OnSale[] {
  const shop =
    shops.get(year) ??
    rivals
      .filter(({ design }) => design.year <= year && design.year >= year - ON_SALE)
      .map(({ company, design }) => {
        const now = { ...design, year };
        const asked = fairFor(now, design.aim).price * (1 + (NERVE[company.name] ?? 0));
        return { company, design, now, price: Math.round(asked / STEP) * STEP };
      })
      .sort((a, b) => a.price - b.price);
  shops.set(year, shop);
  return shop;
}

/** A rival as one group sees it. */
export interface Neighbour extends OnSale {
  fit: number;
  /** What the group would find fair for it. */
  fair: number;
}
export const neighboursFor = (group: BuyerId, year: number): Neighbour[] =>
  rivalsOnSale(year).map((rival) => ({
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
