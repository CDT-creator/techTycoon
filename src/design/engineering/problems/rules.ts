import { catalog } from '../../catalog';
import type { Amount, Option } from '../../catalog/types';
import { type Arriving, isOut, type Shelves } from '../../days';
import { along, up } from '../maths';
import type { Facts } from '../measure';
import { amount, choice, find } from '../parts';
import type { Problem, ProblemGroup } from '../types';
import { gigabytes, mm, NBSP, watts } from '../words';
import { type Fix, fix, set } from './change';

/** Least lower border for each front button, in mm. */
// prettier-ignore
export const BUTTON_BORDER = {
  none: 0, round: 12, pill: 7, touch: 6.5, trackball: 10.5, keys: 10, arrows: 15, letters: 31,
};
/** Cutouts wide enough for a face scanner, or the top border it needs instead. */
export const FACE_CUTOUTS = ['notch', 'smallNotch', 'pill'];
export const FACE_BORDER = 6;
/** Box contents too tall for the slim box. */
export const BULKY = [
  'charger',
  'chargerFast',
  'chargerDesk',
  'earbuds',
  'stand',
  'toteBag',
  'caseLeather',
];

/**
 * What a phone is told whose parts come from a later year. Only an old save can hold one: a phone
 * that is moved back takes the parts there were, by `backdate` in the interface.
 */
export const TOO_NEW = 'Too new for its year';

export const bends = (f: Facts) => f.panel.flexible;
export const isThin = (list: number[], thickness: number) => Math.max(...list) > thickness + 1e-6;
/** Highest step of a ladder that a limit and the shelves allow. */
export const highest = (list: Amount[], most: number, shelves: Shelves) =>
  Math.max(...list.filter((s) => s.value <= most && isOut(s, shelves)).map((s) => s.value));
export const lowestFrom = (list: Amount[], least: number, shelves: Shelves) =>
  list.find((s) => s.value >= least && isOut(s, shelves))?.value;

/** The thinnest borders a factory can make around this screen. */
export function borders(f: Facts) {
  const { year } = f;
  return {
    bezelSide: up(along(year, [2007, 3], [2012, 2.2], [2016, 1.5], [2026, 0.8])),
    bezelTop: up(along(year, [2007, 5], [2014, 3.5], [2018, 2], [2026, 0.9])),
    bezelBottom: up(
      bends(f)
        ? along(year, [2014, 4], [2019, 2.2], [2026, 0.9])
        : along(year, [2007, 6], [2014, 5], [2018, 4], [2026, 2.4]),
    ),
  };
}

/** Millimetres across half a ring of size 1, as in layout.ts. */
const LENS_RADIUS = 6.7;
/** The layout shrinks rings that are too large for the back. Real lenses only shrink this far. */
export const LEAST_RING = 0.72;
/** Size of the rings as drawn, as a share of the size asked for. */
export function ringShare(f: Facts): number {
  const main = f.camera().lenses[0];
  return main ? main.r / (LENS_RADIUS * f.lenses[0]!.ring * f.d.camera.scale) : 0;
}
export const cameraFits = (f: Facts) => ringShare(f) >= LEAST_RING;

/** An option that a design uses, in the words of its sheet. */
export interface Used {
  group: ProblemGroup;
  name: string;
  /** The day it arrived. */
  part: Arriving;
}
/** Every option the design uses. */
export function partsOf(f: Facts): Used[] {
  const { d } = f;
  const { inside, display, details, box, brand } = d;
  const of = (group: ProblemGroup, ...options: Option[]) =>
    options.map((part): Used => ({ group, name: part.name, part }));
  const step = (group: ProblemGroup, list: Amount[], value: number, name: string): Used => ({
    group,
    name,
    part: amount(list, value),
  });
  return [
    ...of('inside', f.chip, f.cooling, f.modem),
    ...of(
      'inside',
      choice('unlock', inside.unlock),
      choice('speakers', inside.speakers),
      choice('haptics', inside.haptics),
      choice('water', inside.water),
    ),
    step('inside', catalog.ram, inside.ram, `${gigabytes(inside.ram)} of memory`),
    step('inside', catalog.storage, inside.storage, `${gigabytes(inside.storage)} of storage`),
    step('inside', catalog.charge, inside.charge, `${watts(inside.charge)} charging`),
    step(
      'inside',
      catalog.wireless,
      inside.wireless,
      `${watts(inside.wireless)} wireless charging`,
    ),
    ...of('display', f.panel, f.resolution, f.glass, choice('cutout', display.cutout)),
    step('display', catalog.refresh, display.refresh, `${display.refresh}${NBSP}Hz`),
    ...of('front', f.selfie, choice('frontButton', d.front.button)),
    ...of(
      'camera',
      ...f.lenses,
      choice('arrangement', d.camera.arrangement),
      choice('housing', d.camera.housing),
      choice('flash', d.camera.flash),
    ),
    ...of('frame', f.frame, choice('finish', d.frame.finish)),
    ...of('back', f.back, choice('pattern', d.back.pattern), choice('finish', d.back.finish)),
    ...of('body', choice('profile', d.body.profile)),
    ...of(
      'details',
      choice('port', details.port),
      choice('grille', details.grille),
      choice('sideKey', details.sideKey),
    ),
    ...of('brand', choice('logoFinish', brand.finish)),
    ...of(
      'box',
      find.stock(box.stock),
      choice('boxStyle', box.style),
      choice('tray', box.tray),
      ...box.contents.map((id) => find.boxItem(id)),
    ),
  ];
}

export type Check = (f: Facts) => Problem | false;
export const problem = (
  level: Problem['level'],
  group: ProblemGroup,
  title: string,
  detail: string,
  remedy?: Fix | false,
): Problem => ({ level, group, title, detail, ...(remedy ? { fix: remedy } : {}) });

export const thicker = (thickness: number) =>
  fix(`Make it ${mm(thickness)} thick`, set('body', { thickness }));

export const SOFT_EDGE = 0.25;

/** Border the front camera needs when there is no cutout for it, in mm. */
export const selfieBorder = (f: Facts) =>
  f.selfie.megapixels && f.d.display.cutout === 'none'
    ? up(along(f.year, [2007, 7], [2013, 6], [2019, 4.5], [2026, 3.6]))
    : 0;
