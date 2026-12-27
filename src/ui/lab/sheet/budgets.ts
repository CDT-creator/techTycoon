import type { Facts } from '../../../design/engineering';
import { sidesOf } from '../../../design/engineering/rounding';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import type { unitsFor } from '../../design/units';
import { inline } from '../../design/words';
import { measure } from '../../kit';
import type { ReadoutId } from '../Readouts';

type Units = ReturnType<typeof unitsFor>;

/** Four things every phone runs out of, and how close this one is. */
export interface Budget {
  id: Extract<ReadoutId, 'space' | 'thickness' | 'heat' | 'hours'>;
  name: string;
  /** Share that is used up. Past 1 the budget is broken. */
  used: number;
  /** "46.8 / 47.1 cm³": what is needed, and what there is. */
  text: string;
  /** What is left, as a sentence. */
  says: string;
}

/** The least that is written of a weight and a thickness, in grams and millimetres. */
export const finest = (u: Units) =>
  u.weight(0).endsWith('oz') ? { weight: 2.835, thick: 0.254 } : { weight: 1, thick: 0.1 };

const NBSP = '\u00a0';
const TENTH = 0.1;

const LAYERS: Record<keyof Facts['needs'], (f: Facts) => string> = {
  space: () => 'the parts inside',
  layers: () => 'the screen, board and back on top of each other',
  camera: (f) =>
    `the ${inline(f.lenses.reduce((a, b) => (b.depth > a.depth ? b : a)).name)} camera`,
  port: () => 'the charging port',
  socket: () => 'the headphone socket',
  stylus: () => 'the stylus',
};

function spaceOf({ space }: Facts): Budget {
  const [used, total] = sidesOf(space.used, space.total, TENTH);
  const cm = (n: number) => measure(n, TENTH, 'cm³');
  const left = total - used;
  return {
    id: 'space',
    name: 'Space',
    used: space.used / Math.max(space.total, TENTH),
    text: `${measure(used, TENTH)} / ${cm(total)}`,
    says:
      left < 0
        ? `The parts need ${cm(-left)} more than there is.`
        : left < 0.35
          ? `${cm(left)} is left inside, which is less than a pea.`
          : `${cm(left)} is left inside.`,
  };
}

function thicknessOf(f: Facts, least: number, u: Units): Budget {
  const { needs, body } = f;
  const [part] = Object.entries(needs).reduce((a, b) => (b[1] > a[1] ? b : a));
  const what = LAYERS[part as keyof Facts['needs']](f);
  const [need, have] = sidesOf(least, body.thickness, finest(u).thick);
  const left = have - need;
  return {
    id: 'thickness',
    name: 'Thickness',
    used: least / body.thickness,
    text: `${u.thick(need).split(NBSP)[0]} / ${u.thick(have)}`,
    says:
      left < 0
        ? `It is ${u.thick(-left)} too thin for ${what}.`
        : left === 0
          ? `It is as thin as it can be over ${what}.`
          : `It has ${u.thick(left)} to spare over ${what}.`,
  };
}

function heatOf({ load, carry, heat }: Facts): Budget {
  const watts = (n: number) => measure(n, TENTH, 'W');
  const held = Math.round(heat.held * 100);
  // A hair too much heat slows nothing down.
  const [made, shed] = sidesOf(held < 100 ? load : Math.min(load, carry), carry, TENTH);
  return {
    id: 'heat',
    name: 'Heat',
    used: made / Math.max(shed, TENTH),
    text: `${measure(made, TENTH)} / ${watts(shed)}`,
    says:
      made > shed
        ? `It makes ${watts(made - shed)} more heat than it can shed, so it slows to ${held}% in a long game.`
        : `It could shed ${watts(shed - made)} more before it has to slow down.`,
  };
}

/** The shortest day is the one engineering counts with, so both complain at the same moment. */
function hoursOf({ hours, usual, year }: Facts): Budget {
  const time = (n: number) => measure(n, TENTH, 'hours');
  const [least, ours] = sidesOf(usual.day, hours, TENTH);
  return {
    id: 'hours',
    name: 'Battery',
    used: usual.day / Math.max(hours, TENTH),
    text: `${measure(least, TENTH)} / ${measure(ours, TENTH, 'h')}`,
    says:
      least > ours
        ? `It stops ${time(least - ours)} before the shortest day that buyers of ${year} accept.`
        : `It lasts ${time(ours - least)} longer than buyers of ${year} insist on.`,
  };
}

/** The budgets of a phone, the tightest first. */
export function budgetsOf(design: PhoneDesign, u: Units): Budget[] {
  const f = factsOf(design);
  const { thinnest } = figuresOf(design);
  return [spaceOf(f), thicknessOf(f, thinnest, u), heatOf(f), hoursOf(f)].sort(
    (a, b) => b.used - a.used,
  );
}
