import { isOut, type Shelves } from '../design/days';
import { mostSupport } from '../design/selwick';
import { lastChange } from '../design/shelves';
import { settle } from '../design/templates/settle';
import type { PhoneDesign } from '../design/types';
import { partsIn, stopsOf } from '../design/worked';
import { shelvesToday, yearToday } from './calendar';
import { priceOf } from './level';
import { spendable } from './money';
import type { Business } from './types';

/**
 * What a design is to the company. It is worked out each time and never saved, so it cannot
 * disagree with the project and the products.
 *
 * - `draft`: nobody has signed it.
 * - `signed`: everything in it is out, and it can go into development today.
 * - `older`: signed, but drawn for a year that is over. It has to be brought up to this one first.
 * - `concept`: signed, with something in it that is still to come. It waits on its shelf.
 * - `ready`: drawn for a later year, and now the last of its parts has come. Once it is brought to
 *   this year it can be built.
 * - `developing`: on the bench.
 * - `selling`: in the shops.
 * - `sold`: its sale is over.
 */
export type Standing =
  'draft' | 'signed' | 'older' | 'concept' | 'ready' | 'developing' | 'selling' | 'sold';

type Clock = Pick<Business, 'opened' | 'day'>;
type Known = Pick<Business, 'project' | 'products' | 'opened' | 'day'> | null | undefined;

export const productOf = (business: Known, id: string) =>
  business?.products.find((p) => p.design === id);

export function standingOf(design: PhoneDesign, business: Known): Standing {
  const product = productOf(business, design.id);
  if (product) return product.closed === null ? 'selling' : 'sold';
  if (business?.project?.design === design.id) return 'developing';
  if (design.stage !== 'locked') return 'draft';
  if (!business) return 'signed';
  if (waitsFor(design, business).length) return 'concept';
  const year = yearToday(business);
  return design.year === year ? 'signed' : design.year < year ? 'older' : 'ready';
}

/** The parts of a phone that nobody sells yet, by their names, the last to come first. */
export function waitsFor(design: PhoneDesign, clock: Clock): string[] {
  const shelves = { ...shelvesToday(clock), own: design.own };
  const late = partsIn(design).filter(({ part }) => !isOut(part, shelves));
  return [...new Set(late.map(({ name }) => name))];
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
  const missing = waitsFor(design, business);
  switch (standingOf(design, business)) {
    case 'draft':
      return no(`${name} is not signed yet. Its sheet is waiting for a line.`);
    case 'developing':
      return no(`${name} is on the bench already.`);
    case 'selling':
    case 'sold':
      return no(`${name} has been built. The next model starts from a copy.`);
    case 'concept':
      return no(
        missing.length > 1
          ? `${name} waits for “${missing[0]}” and ${missing.length - 1} more. Nobody sells them yet.`
          : `${name} waits for “${missing[0]}”. Nobody sells it yet.`,
      );
    case 'ready':
      return no(
        `${name} was drawn for ${year}, and everything in it is out already. In ${now} it costs more.`,
        'bringUp',
      );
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
  /** Whether more than its day had to change, so that it needs a new signature. */
  changed: boolean;
}
/**
 * A phone as it goes on from today: one of this year is drawn from today's shelves, if all of it
 * lies there and still works. One of another year stays where it is until it is brought up.
 */
export function drawnToday(design: PhoneDesign, clock: Clock) {
  const { year, day } = shelvesToday(clock);
  if (design.year !== year || design.day === day || waitsFor(design, clock).length) return design;
  const now: PhoneDesign = { ...design, day };
  return stopsOf(now).length > stopsOf(design).length ? design : now;
}

/**
 * A draft without a day has its whole year open to it, the months still to come as well. In a company with a
 * calendar that is only for concepts, so one of this year goes on from today's shelves. So does one of an
 * earlier year that was begun before there was a calendar; after that somebody chose the year on purpose.
 */
export function ontoShelves(draft: PhoneDesign, clock: Clock, before = false): PhoneDesign {
  if (draft.stage !== 'draft' || draft.day) return draft;
  const shelves = shelvesToday(clock);
  if (draft.year === shelves.year) return drawnToday(draft, clock);
  const older = before && draft.year < shelves.year && !waitsFor(draft, clock).length;
  return older ? modernised(draft, shelves).design : draft;
}
/** Something that nobody can build yet: a phone of a later year, or one with a part still to come. */
export const isConcept = (design: PhoneDesign, clock: Clock) =>
  design.year > yearToday(clock) || waitsFor(design, clock).length > 0;

/**
 * Whether a phone may be brought up to today: one of another year, or one that was begun before
 * something came that it could have now. Never one that waits for a part, and none by itself.
 */
export function mayBringUp(design: PhoneDesign, business: Business): boolean {
  if (freedomOf(design, business) !== 'all' || waitsFor(design, business).length) return false;
  const { year, day } = shelvesToday(business);
  if (design.year !== year) return true;
  return !!design.day && !!day && design.day < lastChange(year, day);
}

/**
 * A design brought up to a day. What is in it is still sold, usually for less. Only what no longer
 * works is changed: a radio whose masts have gone, or too little memory for the new system.
 */
export function modernised(design: PhoneDesign, { year, day }: Shelves): Modern {
  const moved: PhoneDesign = {
    ...design,
    year,
    day,
    software: { support: Math.min(mostSupport(year), design.software.support) },
  };
  const mended = settle({ ...moved, year: design.year, day: design.day }, moved);
  const same = (Object.keys(moved) as (keyof PhoneDesign)[]).every(
    (key) => mended[key] === moved[key],
  );
  return { design: mended, changed: !same };
}
