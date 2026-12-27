import { buyerBy } from '../../../design/buyers';
import { catalog } from '../../../design/catalog';
import { starters } from '../../../design/presets';
import { type Klass, template } from '../../../design/templates';
import type { BuyerId, PhoneDesign } from '../../../design/types';
import { backdate } from '../../design/backdate';
import { modelName, sequelName } from '../starting';

/** How a new phone begins: from a class of phone, from one of your own, or from a finished design. */
export type Way = 'fresh' | 'yours' | 'ready';

export interface Choice {
  way: Way;
  year: number;
  klass: Klass;
  /** The phone of your own to copy. */
  yours?: PhoneDesign;
  ready: PhoneDesign;
  /** Who it is for. Until the player says so, it follows from the class. */
  aim?: BuyerId;
}

export const classes: { id: Klass; name: string; text: string }[] = [
  { id: 'entry', name: 'Entry', text: 'Cheap parts that have been about for a while' },
  { id: 'middle', name: 'Middle', text: 'What most people carry this year' },
  { id: 'top', name: 'Top', text: 'New parts, good materials and a bill to match' },
];
const AIMS: Record<Klass, BuyerId> = { entry: 'students', middle: 'everyday', top: 'creators' };

/** The phone a choice leads to, before it has a name of its own. */
export function phoneOf({ way, year, klass, yours, ready, aim }: Choice): PhoneDesign {
  if (way === 'ready') return { ...ready, aim: aim ?? ready.aim };
  if (way === 'yours' && yours) return { ...movedTo(yours, year), aim: aim ?? yours.aim };
  return { ...template(year, klass), aim: aim ?? AIMS[klass] };
}

/** A phone copied to another year. Going back, parts from the future make way for older ones. */
export const movedTo = (design: PhoneDesign, year: number): PhoneDesign =>
  year < design.year ? backdate(design, year) : { ...design, year };

export function nameOf({ way, yours, ready }: Choice, designs: PhoneDesign[]): string {
  if (way === 'ready') return ready.name;
  return way === 'yours' && yours ? sequelName(yours.name, designs) : modelName(designs);
}

/** What it was made from, in a sentence: "Middle-class parts of 2012, for students." */
export function originOf({ way, year, klass, yours, ready, aim }: Choice): string {
  const buyer = aim ? `, for ${buyerBy(aim).name.toLowerCase()}` : '';
  if (way === 'ready') return `A finished design of ${ready.year}${buyer}.`;
  if (way === 'yours' && yours) return `${yours.name} taken to ${year}${buyer}.`;
  const { name } = classes.find((c) => c.id === klass)!;
  return `${name}-class parts of ${year}${buyer}.`;
}

/** The finished design from a year, or the one nearest to it. */
export const readyIn = (year: number, now: PhoneDesign): PhoneDesign =>
  starters.reduce(
    (best, d) => (Math.abs(d.year - year) < Math.abs(best.year - year) ? d : best),
    now,
  );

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
