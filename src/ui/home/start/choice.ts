import { type Business, modernised, waitsFor } from '../../../business';
import { buyerBy } from '../../../design/buyers';
import { catalog } from '../../../design/catalog';
import type { Day, Shelves } from '../../../design/days';
import { starters } from '../../../design/presets';
import { type Klass, template } from '../../../design/templates';
import type { BuyerId, Company, PhoneDesign } from '../../../design/types';
import { backdate, tooNewFor } from '../../design/backdate';
import { betterFor } from '../../lab/sheet/people';
import { modelName, sequelName } from '../../../state/naming';
import { plainPhone } from './plain';

/** How a new phone begins: from a class of phone, from one of your own, or from a finished design. */
export type Way = 'fresh' | 'yours' | 'ready';

/** What a new phone is built from: the parts of a class, or the least there is. */
export type Start = Klass | 'blank';

export interface Choice {
  way: Way;
  year: number;
  /** Today, where the year is the one the company lives in. */
  day?: Day;
  klass: Start;
  /** The phone of your own to copy. */
  yours?: PhoneDesign;
  ready: PhoneDesign;
  /** Who it is for. Until the player says so, it follows from the phone. */
  aim?: BuyerId;
}

export const starts: { id: Start; name: string; text: string }[] = [
  { id: 'entry', name: 'Entry', text: 'Cheap parts that have been about for a while.' },
  { id: 'middle', name: 'Middle', text: 'Proven parts at a price most people pay.' },
  { id: 'top', name: 'Top', text: 'New parts, good materials and a bill to match.' },
  {
    id: 'blank',
    name: 'Blank',
    text: 'Grey plastic and the least that works. The most freedom, and the most work.',
  },
];
/** Who each class is made for. */
const AIMS: Record<Start, BuyerId> = {
  entry: 'students',
  middle: 'everyday',
  top: 'creators',
  blank: 'students',
};
/** The phone that a start stands for in a year, or on a day of it. */
export const startIn = (shelves: Shelves, start: Start): PhoneDesign =>
  start === 'blank' ? plainPhone(shelves) : template(shelves.year, start, shelves.day);

/** The phone a choice leads to, before it has a name of its own. */
export function phoneOf({ way, year, day, klass, yours, ready, aim }: Choice): PhoneDesign {
  if (way === 'ready')
    return { ...(day ? movedTo(ready, { year, day }) : ready), aim: aim ?? ready.aim };
  if (way === 'yours' && yours) return { ...movedTo(yours, { year, day }), aim: aim ?? yours.aim };
  const made = { ...startIn({ year, day }, klass), day, aim: aim ?? AIMS[klass] };
  // In some years the parts of a class suit others clearly better than the group it is made for.
  return aim ? made : { ...made, aim: betterFor(made) ?? made.aim };
}

/**
 * A phone copied to another day. Parts that were not out by then make way for older ones, and what no longer
 * works for ones that do.
 */
export const movedTo = (design: PhoneDesign, { year, day }: Shelves): PhoneDesign =>
  tooNewFor(design, { year, day }).length
    ? backdate(design, { year, day })
    : modernised(design, { year, day }).design;

/** The finished designs that could be built today, brought to this day. */
export const buildable = (
  designs: readonly PhoneDesign[],
  clock: Pick<Business, 'opened' | 'day'>,
): PhoneDesign[] => designs.filter((d) => !waitsFor(d, clock).length);

export function nameOf({ way, yours, ready }: Choice, designs: PhoneDesign[]): string {
  if (way === 'ready') return ready.name;
  return way === 'yours' && yours ? sequelName(yours.name, designs) : modelName(designs);
}

/** What it was made from, in a sentence: "Middle-class parts of 2012, for students." */
export function originOf({ way, year, klass, yours, ready, aim }: Choice): string {
  const buyer = aim ? `, for ${buyerBy(aim).name.toLowerCase()}` : '';
  if (way === 'ready') return `A finished design of ${ready.year}${buyer}.`;
  if (way === 'yours' && yours) return `${yours.name} taken to ${year}${buyer}.`;
  if (klass === 'blank') return `A blank phone of ${year}${buyer}.`;
  const { name } = starts.find((c) => c.id === klass)!;
  return `${name}-class parts of ${year}${buyer}.`;
}

/** The finished design from a year, or the one nearest to it. */
export const readyIn = (year: number, now: PhoneDesign): PhoneDesign =>
  starters.reduce(
    (best, d) => (Math.abs(d.year - year) < Math.abs(best.year - year) ? d : best),
    now,
  );

/** How the cards show a phone, always the same, so that each picture is taken once. */
export const shotOf = (design: PhoneDesign, company: Company | null) =>
  ({ design, company, view: 'back', width: 220, height: 190 }) as const;

export interface Aged {
  part: string;
  name: string;
  /** Years since it arrived. */
  years: number;
}

/** From this age on, reviewers call a part old. */
const OLD = 3;

/** Parts of a phone that were new some years ago, the oldest first. */
export function agedIn(design: PhoneDesign, year: number): Aged[] {
  const { inside, camera, display } = design;
  const parts: [part: string, list: { id: string; name: string; year: number }[], id: string][] = [
    ['Chip', catalog.chips, inside.chip],
    ['Screen', catalog.panels, display.panel],
    ['Main camera', catalog.lenses, camera.lenses[0] ?? ''],
    ['Radio', catalog.modems, inside.modem],
    ['Glass', catalog.glasses, display.glass],
  ];
  return parts
    .flatMap(([part, list, id]) => {
      const found = list.find((o) => o.id === id);
      return found ? [{ part, name: found.name, years: year - found.year }] : [];
    })
    .filter((a) => a.years >= OLD)
    .toSorted((a, b) => b.years - a.years);
}
