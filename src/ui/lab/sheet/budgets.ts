import type { Facts } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../design/figures';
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

const NBSP = '\u00a0';
/** Under this share of the usual battery life, buyers complain. The same line engineering draws. */
const ENOUGH = 0.72;

const LAYERS: Record<Exclude<keyof Facts['needs'], 'space'>, (f: Facts) => string> = {
  layers: () => 'the screen, board and back on top of each other',
  camera: (f) =>
    `the ${inline(f.lenses.reduce((a, b) => (b.depth > a.depth ? b : a)).name)} camera`,
  port: () => 'the charging port',
  socket: () => 'the headphone socket',
  stylus: () => 'the stylus',
};

function spaceOf({ space }: Facts): Budget {
  const left = space.total - space.used;
  const cm = (n: number) => measure(Math.abs(n), 0.1, 'cm³');
  return {
    id: 'space',
    name: 'Space',
    used: space.used / Math.max(space.total, 0.1),
    text: `${measure(space.used, 0.1)} / ${cm(space.total)}`,
    says:
      left < -0.05
        ? `The parts need ${cm(left)} more than there is.`
        : left < 0.35
          ? `${cm(left)} is left inside, which is less than a pea.`
          : `${cm(left)} is left inside.`,
  };
}

function thicknessOf(f: Facts, u: Units): Budget {
  const { needs, body } = f;
  const stacks = Object.entries(needs).filter(([id]) => id !== 'space');
  const [part, need] = stacks.reduce((a, b) => (b[1] > a[1] ? b : a));
  const what = LAYERS[part as keyof typeof LAYERS](f);
  const left = body.thickness - need;
  return {
    id: 'thickness',
    name: 'Thickness',
    used: need / body.thickness,
    text: `${u.thick(need).split(NBSP)[0]} / ${u.thick(body.thickness)}`,
    says:
      left < -0.05
        ? `It is ${u.thick(-left)} too thin for ${what}.`
        : `${what[0]!.toUpperCase()}${what.slice(1)} leaves ${u.thick(Math.max(0, left))} of the thickness.`,
  };
}

function heatOf({ load, carry, heat }: Facts): Budget {
  const watts = (n: number) => measure(Math.abs(n), 0.1, 'W');
  return {
    id: 'heat',
    name: 'Heat',
    used: load / Math.max(carry, 0.1),
    text: `${measure(load, 0.1)} / ${watts(carry)}`,
    says:
      load > carry
        ? `It makes ${watts(load - carry)} more heat than it can shed, so it slows to ${Math.round(heat.held * 100)}% in a long game.`
        : `It could shed ${watts(carry - load)} more before it has to slow down.`,
  };
}

function hoursOf({ hours, usual, year }: Facts): Budget {
  const least = usual.hours * ENOUGH;
  const time = (n: number) => measure(Math.abs(n), 0.1, 'hours');
  return {
    id: 'hours',
    name: 'Battery',
    used: least / Math.max(hours, 0.1),
    text: `${measure(least, 0.1)} / ${measure(hours, 0.1, 'h')}`,
    says:
      hours < least
        ? `It stops ${time(least - hours)} before the shortest day buyers of ${year} accept.`
        : `It lasts ${time(hours - least)} longer than buyers of ${year} insist on.`,
  };
}

/** The budgets of a phone, the tightest first. */
export function budgetsOf(design: PhoneDesign, u: Units): Budget[] {
  const f = factsOf(design);
  return [spaceOf(f), thicknessOf(f, u), heatOf(f), hoursOf(f)].sort((a, b) => b.used - a.used);
}
