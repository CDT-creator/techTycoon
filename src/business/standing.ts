import { settle } from '../design/templates/settle';
import type { PhoneDesign } from '../design/types';
import { stopsOf } from '../design/worked';
import { mostSupport } from '../design/selwick';
import { yearToday } from './calendar';
import { priceOf } from './level';
import { spendable } from './money';
import type { Business } from './types';

/**
 * What a design is to the company. It is worked out each time and never saved, so it cannot
 * disagree with the project and the products.
 *
 * - `draft`: nobody has signed it.
 * - `signed`: it can go into development today.
 * - `older`: signed, but drawn for a year that is over. It has to be brought up to the year first.
 * - `concept`: signed, with parts of a later year. It waits on its shelf.
 * - `developing`: on the bench.
 * - `selling`: in the shops.
 * - `sold`: its sale is over.
 */
export type Standing = 'draft' | 'signed' | 'older' | 'concept' | 'developing' | 'selling' | 'sold';

type Known = Pick<Business, 'project' | 'products' | 'opened' | 'day'> | null | undefined;

export const productOf = (business: Known, id: string) =>
  business?.products.find((p) => p.design === id);

export function standingOf(design: PhoneDesign, business: Known): Standing {
  const product = productOf(business, design.id);
  if (product) return product.closed === null ? 'selling' : 'sold';
  if (business?.project?.design === design.id) return 'developing';
  if (design.stage !== 'locked') return 'draft';
  if (!business) return 'signed';
  const year = yearToday(business);
  return design.year === year ? 'signed' : design.year < year ? 'older' : 'concept';
}

/** What may still be changed in a design: everything, only the box and the buyers, or nothing. */
export type Freedom = 'all' | 'box' | 'none';
export function freedomOf(design: PhoneDesign, business: Known): Freedom {
  const standing = standingOf(design, business);
  if (standing === 'selling' || standing === 'sold') return 'none';
  if (standing !== 'developing') return 'all';
  return business?.project?.order ? 'none' : 'box';
}
/** Why a design is not as free as it was, for a message. Empty while it is. */
export function whyFrozen(design: PhoneDesign, business: Known): string {
  const freedom = freedomOf(design, business);
  if (freedom === 'all') return '';
  if (freedom === 'box')
    return `${design.name} is on the bench. Its box and its buyers are open until the order.`;
  return standingOf(design, business) === 'developing'
    ? `${design.name} has been ordered as it is.`
    : `${design.name} stays as it was sold. “The next model” starts from a copy.`;
}
/** A phone that was sold is part of the books. One on the bench is shelved, not scrapped. */
export const mayScrap = (design: PhoneDesign, business: Known) =>
  freedomOf(design, business) === 'all';

export type Answer = { ok: true } | { ok: false; why: string; cure?: 'bringUp' };
const no = (why: string, cure?: 'bringUp'): Answer => ({ ok: false, why, ...(cure && { cure }) });

/** Whether a phone may go into development today. When it may not, why, in a sentence. */
export function mayDevelop(design: PhoneDesign, business: Business): Answer {
  const { name, year } = design;
  const now = yearToday(business);
  switch (standingOf(design, business)) {
    case 'draft':
      return no(`${name} is not signed yet. Its sheet is waiting for a line.`);
    case 'developing':
      return no(`${name} is on the bench already.`);
    case 'selling':
    case 'sold':
      return no(`${name} has been built. The next model starts from a copy.`);
    case 'concept':
      return no(`${name} is drawn with parts of ${year}. It waits on its shelf until then.`);
    case 'older':
      return no(
        `${name} was drawn for ${year}, and this is ${now}. Its parts are still sold, for less.`,
        'bringUp',
      );
  }
  if (business.project) return no('There is one bench, and another phone is on it.');
  const [stop] = stopsOf(design);
  if (stop) return no(`It cannot be built as it is. ${stop.detail}`);
  const least = priceOf('test', now) + priceOf('tooling', now);
  if (spendable(business, now) < least)
    return no('There is not enough money for the tests and the tools, let alone for phones.');
  return { ok: true };
}

export interface Modern {
  design: PhoneDesign;
  /** Whether more than the year had to change, so that it needs a new signature. */
  changed: boolean;
}
/**
 * An older design brought up to a year. Its parts are still sold, for less. Only what no longer
 * works is changed: a radio whose masts have gone, or too little memory for the new system.
 */
export function modernised(design: PhoneDesign, year: number): Modern {
  const moved: PhoneDesign = {
    ...design,
    year,
    software: { support: Math.min(mostSupport(year), design.software.support) },
  };
  const mended = settle({ ...moved, year: design.year }, moved);
  const same = (Object.keys(moved) as (keyof PhoneDesign)[]).every(
    (key) => mended[key] === moved[key],
  );
  return { design: mended, changed: !same };
}
