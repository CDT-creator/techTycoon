import { isNew, isOut } from '../../design/days';
import type { Facts } from '../../design/engineering';
import { tightnessOf } from '../../design/engineering/budgets';
import { along } from '../../design/engineering/maths';
import { choice } from '../../design/engineering/parts';
import { mAh, mm } from '../../design/engineering/words';
import type { FrontButton, PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import type { Place, Project } from '../types';
import { wearOf } from './bugCount';
import type { TroubleId } from './troubles/kinds';
import { buildable, type Change, onDial, otherFinish, remake, set } from './change';

/** Another way to make the phone that takes the cause away, and what goes with it. */
interface WayRound {
  what: string;
  change: Change;
}
interface FaultRow {
  id: string;
  /** In the middle of a sentence: "a gap between glass and frame". */
  name: string;
  /** What is new, tight or unusual in this phone that brings it. */
  why: string;
  place: Place;
  /** How likely it is, 0 to 1. */
  chance(f: Facts): number;
  round(d: PhoneDesign, f: Facts): WayRound | null;
}

const bench = (at: (Place & { at: 'lab' })['bench'], page: string): Place => ({
  at: 'lab',
  bench: at,
  page,
});
const spentOf = (f: Facts, id: 'space' | 'thickness') =>
  tightnessOf(f).find((t) => t.id === id)!.used;
const dull = (d: PhoneDesign, part: 'frame' | 'back'): WayRound | null => {
  const finish = otherFinish(d, part, ['matte', 'satin', 'brushed']);
  return finish
    ? { what: `A ${finish} ${part}, which hides it`, change: set(part, { finish }) }
    : null;
};
const plainBack = (d: PhoneDesign): WayRound | null =>
  d.back.material === 'polycarbonate'
    ? null
    : { what: 'A back of matte plastic instead', change: remake('back', 'polycarbonate') };
const lens = ({ d }: Facts) => d.camera.lenses.length;
/** How often a key stays down: the more of them, the likelier. */
const STICKS: Partial<Record<FrontButton, number>> = { keys: 0.05, letters: 0.08 };

/** What can go wrong in a factory. Each belongs to something a design chose. */
const rows: FaultRow[] = [
  {
    id: 'seam',
    name: 'a gap between glass and frame',
    why: 'There is little room between the parts and the shell.',
    place: bench('drawing', 'thickness'),
    chance: (f) => 0.04 + along(spentOf(f, 'thickness'), [0.93, 0], [1, 0.08]),
    round: (d) => dull(d, 'frame'),
  },
  {
    id: 'bulge',
    name: 'a battery that presses on the back',
    why: 'The inside is nearly full.',
    place: bench('power', 'battery'),
    chance: (f) => along(spentOf(f, 'space'), [0.95, 0], [1, 0.1]),
    round: (d) => {
      const battery = onDial('battery', d.inside.battery * 0.94, 'down');
      return battery < d.inside.battery
        ? { what: `A battery of ${mAh(battery)}`, change: set('inside', { battery }) }
        : null;
    },
  },
  {
    id: 'bend',
    name: 'a frame that gives by a hair',
    why: 'The body is thinner than the factory is used to.',
    place: bench('drawing', 'thickness'),
    chance: (f) => along(f.body.thickness / f.usual.thickness, [0.8, 0.16], [0.95, 0]),
    round: (d) => {
      const thickness = onDial('thickness', d.body.thickness + 0.4);
      return { what: `A body of ${mm(thickness)}`, change: set('body', { thickness }) };
    },
  },
  {
    id: 'lift',
    name: 'glass that lifts at one corner',
    why: 'The glass is curved.',
    place: bench('display', 'shape'),
    chance: (f) => (f.d.display.curve > 0.02 ? 0.08 + f.d.display.curve * 0.12 : 0),
    round: (d) =>
      d.display.curve ? { what: 'Flat glass', change: set('display', { curve: 0 }) } : null,
  },
  {
    id: 'line',
    name: 'a faint line down one side of the screen',
    why: 'Hardly anybody has built with this screen.',
    place: bench('display', 'panel'),
    chance: (f) => (isNew(f.panel, f.d) ? 0.12 : 0),
    round: (d, f) => ({
      what: 'A dimmer setting, which hides it',
      change: set('display', {
        brightness: onDial('brightness', Math.min(d.display.brightness, f.usual.brightness * 0.7)),
      }),
    }),
  },
  {
    id: 'chip',
    name: 'a back that chips round the camera',
    why: 'The back is hard and brittle.',
    place: bench('materials', 'back'),
    chance: (f) =>
      ['glass', 'ceramic'].includes(f.back.look) ? (isNew(f.back, f.d) ? 0.14 : 0.05) : 0,
    round: plainBack,
  },
  {
    id: 'shrink',
    name: 'a back that shrinks and shows a white line',
    why: 'The back is a natural material, and no two pieces are alike.',
    place: bench('materials', 'back'),
    chance: (f) => (['leather', 'wood', 'fabric'].includes(f.back.look) ? 0.13 : 0),
    round: plainBack,
  },
  {
    id: 'shades',
    name: 'two shades of the same colour',
    why: 'Paint on metal never dries the same way twice.',
    place: bench('materials', 'surface'),
    chance: (f) => (f.back.look === 'metal' && f.d.back.finish !== 'brushed' ? 0.07 : 0),
    round: (d) => dull(d, 'back'),
  },
  {
    id: 'scratch',
    name: 'fine scratches on the frame before it is packed',
    why: 'A polished frame shows everything.',
    place: bench('materials', 'surface'),
    chance: (f) =>
      f.frame.look === 'metal' && ['polished', 'gloss'].includes(f.d.frame.finish) ? 0.07 : 0,
    round: (d) => dull(d, 'frame'),
  },
  {
    id: 'key',
    name: 'a key that stays down',
    why: 'Every key is one more thing that can stick.',
    place: bench('features', 'keys'),
    chance: (f) => STICKS[f.d.front.button] ?? 0,
    round: (d) =>
      isOut(choice('frontButton', 'pill'), d)
        ? { what: 'One wide button instead of keys', change: set('front', { button: 'pill' }) }
        : null,
  },
  {
    id: 'rail',
    name: 'a camera cover that sticks half open',
    why: 'The cover runs on a rail, and a rail has to be straight.',
    place: bench('optics', 'housing'),
    chance: (f) => (f.d.camera.housing === 'slider' ? 0.08 : 0),
    round: () => ({ what: 'A lens without a cover', change: set('camera', { housing: 'none' }) }),
  },
  {
    id: 'creak',
    name: 'a back that creaks',
    why: 'A back that comes off is held by clips, and clips move.',
    place: bench('power', 'battery'),
    chance: (f) => (f.d.details.openBack ? 0.05 : 0),
    round: () => ({ what: 'A back that is glued on', change: set('details', { openBack: false }) }),
  },
  {
    id: 'ball',
    name: 'a trackball that collects dust',
    why: 'A trackball is open to the world.',
    place: bench('features', 'keys'),
    chance: (f) => (f.d.front.button === 'trackball' ? 0.1 : 0),
    round: () => ({
      what: 'A round button instead of the ball',
      change: set('front', { button: 'round' }),
    }),
  },
  {
    id: 'leak',
    name: 'a seal that lets water in',
    why: 'Seals have to be perfect, and there are many of them.',
    place: bench('features', 'water'),
    chance: (f) =>
      ['ip67', 'ip68'].includes(f.d.inside.water) ? (f.d.details.headphone ? 0.09 : 0.05) : 0,
    round: () => ({
      what: 'A phone that is only splashproof',
      change: set('inside', { water: 'splash' }),
    }),
  },
  {
    id: 'reader',
    name: 'a reader that misses every fifth finger',
    why: 'The reader has to see through the screen.',
    place: bench('features', 'unlock'),
    chance: (f) => (['underScreen', 'faceAndUnder'].includes(f.d.inside.unlock) ? 0.05 : 0),
    round: () => ({ what: 'The reader on the back', change: set('inside', { unlock: 'rear' }) }),
  },
  {
    id: 'crooked',
    name: 'lens rings that sit crooked',
    why: 'Several lenses have to line up to a tenth of a millimetre.',
    place: bench('optics', 'layout'),
    chance: (f) => (lens(f) > 1 ? 0.02 * lens(f) : 0),
    round: (d) => {
      const scale = onDial('scale', d.camera.scale - 0.15);
      return scale < d.camera.scale
        ? { what: 'Smaller rings, which hide it', change: set('camera', { scale }) }
        : null;
    },
  },
  {
    id: 'tick',
    name: 'a fan that ticks',
    why: 'It has a part that turns.',
    place: bench('core', 'cooling'),
    chance: (f) => (f.cooling.id === 'fan' ? 0.14 : 0),
    round: () => ({ what: 'No fan', change: set('inside', { cooling: 'graphiteStack' }) }),
  },
  {
    id: 'rubs',
    name: 'a logo that comes off with a thumbnail',
    why: 'The logo is laid on, not printed.',
    place: bench('brand', 'logo'),
    chance: (f) =>
      f.d.brand.place !== 'none' && ['mirror', 'foil', 'glow'].includes(f.d.brand.finish)
        ? 0.04
        : 0,
    round: () => ({ what: 'A printed logo', change: set('brand', { finish: 'print' }) }),
  },
];
/** Faults that would tell the story of a trouble of the prototype once more. */
const TOLD: Partial<Record<TroubleId, readonly string[]>> = {
  thickness: ['seam'],
  space: ['bulge', 'seam'],
  frame: ['bend'],
  lens: ['crooked', 'rail'],
  keys: ['key'],
  buttons: ['key', 'ball'],
  light: ['line'],
};
const rowBy = new Map(rows.map((row) => [row.id, row]));

export const isFault = (id: string) => rowBy.has(id);
/** In the middle of a sentence: "a gap between glass and frame". */
export const faultName = (id: string) => rowBy.get(id)?.name ?? 'a fault from the factory';
export const faultPlace = (id: string): Place => rowBy.get(id)?.place ?? { at: 'factory' };

/** The fault that goes out with the phones, if one does. */
export const shippedFault = ({ fault }: Pick<Project, 'fault'>) =>
  fault?.answer === 'shipped' ? fault.id : null;

/** However daring a phone is, some first samples come out well. */
const MOST = 0.7;
/**
 * Every feature is one more thing to fit, so a phone full of them makes each weakness likelier. One
 * phone more in a hundred that comes back adds a sixth.
 */
const BY_WEAR = 16;

export interface Risk {
  id: string;
  name: string;
  why: string;
  place: Place;
  /** 0 to 1. */
  weight: number;
}
export interface FactoryRisk {
  /** The chance that the first phones have a fault at all, 0 to 1. */
  chance: number;
  /** Where it would come from, the likeliest first. */
  risks: Risk[];
}

/** How to take the cause of a fault out of a phone. Null where the phone could not be built then. */
export function wayRound(id: string, design: PhoneDesign): WayRound | null {
  const way = rowBy.get(id)?.round(design, factsOf(design));
  return way && buildable(design, way.change(design)) ? way : null;
}

/**
 * What may go wrong at the factory with this very phone. The sheet can say so before anybody pays. What was wrong
 * with its prototype has been looked at by everybody, so it does not happen again.
 */
export function factoryRisk(design: PhoneDesign, trouble?: TroubleId): FactoryRisk {
  const f = factsOf(design);
  const busy = Math.max(0.5, 1 + BY_WEAR * wearOf(design));
  const told = (trouble && TOLD[trouble]) ?? [];
  const risks = rows
    .filter(({ id }) => !told.includes(id))
    .map(({ id, name, why, place, chance }) => ({ id, name, why, place, weight: chance(f) * busy }))
    .filter(({ weight }) => weight > 0.005)
    // A question needs three answers, so a fault that could not be designed away is not asked about.
    .filter(({ id }) => wayRound(id, design))
    .sort((a, b) => b.weight - a.weight);
  return {
    chance: Math.min(
      MOST,
      risks.reduce((sum, { weight }) => sum + weight, 0),
    ),
    risks,
  };
}
