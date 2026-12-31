import type { Facts } from '../../../design/engineering';
import { type BudgetId, thickestNeed, tightnessOf } from '../../../design/engineering/budgets';
import { inline, mm, NBSP } from '../../../design/engineering/words';
import { newParts } from '../../../design/newParts';
import { tenth } from '../../rounding';
import {
  biggerBattery,
  cooler,
  dimmer,
  flatterPart,
  largerBody,
  slowerChip,
  smallerBattery,
  thickerBody,
} from '../waysOut';
import type { Kind } from './kinds';

const budget = (id: BudgetId) => (f: Facts) => tightnessOf(f).find((t) => t.id === id)!;
/** Each part that nobody has built with before is a little larger, or warmer, than its sheet says. */
const news = (f: Facts, each: number) => Math.min(5, newParts(f.d).length) * each;

const IN_THE_WAY: Record<keyof Facts['needs'], (f: Facts) => string> = {
  space: () => 'the battery',
  layers: () => 'the board under the screen',
  camera: (f) =>
    `the ${inline(f.lenses.reduce((a, b) => (b.depth > a.depth ? b : a)).name)} camera`,
  port: () => 'the charging port',
  socket: () => 'the headphone socket',
  stylus: () => 'the pen',
};

/** The four things every phone runs out of. The sheet names the tightest of them before anybody signs. */
export const budgets: Kind[] = [
  {
    id: 'space',
    place: { at: 'lab', bench: 'power', page: 'battery' },
    drawn: budget('space'),
    slips: (f) => 0.035 + news(f, 0.008),
    usual: 0.03,
    step: 0.1,
    says: (_, __, over) =>
      `The parts came out ${over}${NBSP}cm³ larger than the room for them. The back does not close.`,
    paid: 'A battery made to measure',
    tries: (d) => [smallerBattery(d), thickerBody(d), largerBody(d), thickerBody(d, 10)],
  },
  {
    id: 'thickness',
    place: { at: 'lab', bench: 'drawing', page: 'thickness' },
    drawn: budget('thickness'),
    slips: (f) => 0.022 + news(f, 0.006),
    usual: 0.045,
    step: 0.1,
    says: (f, _, over) =>
      `The prototype is ${mm(over)} thicker than drawn. What stands out is ${IN_THE_WAY[thickestNeed(f)](f)}.`,
    paid: 'Parts made to measure',
    tries: (d, f) => [
      flatterPart(d, f),
      smallerBattery(d),
      thickerBody(d),
      largerBody(d),
      thickerBody(d, 10),
    ],
  },
  {
    id: 'heat',
    place: { at: 'lab', bench: 'core', page: 'cooling' },
    drawn: budget('heat'),
    slips: (f) => 0.05 + news(f, 0.015),
    usual: 0.1,
    step: 0.1,
    says: (f, _, over) =>
      `The ${f.chip.name} makes ${over}${NBSP}W more than the body gets rid of, so it slows down sooner than drawn.`,
    paid: 'A cooler made to measure',
    tries: (d, f) => [
      cooler(f),
      slowerChip(d, f),
      thickerBody(d),
      largerBody(d),
      thickerBody(d, 10),
    ],
  },
  {
    id: 'hours',
    place: { at: 'lab', bench: 'power', page: 'battery' },
    drawn: budget('hours'),
    slips: (f) => 0.05 + news(f, 0.02),
    usual: 0.08,
    step: 0.1,
    says: (_, { need, have }) =>
      `The prototype runs for ${tenth(have)} hours. The shortest day that buyers accept has ${tenth(need)}.`,
    paid: 'Two engineers fine-tuning',
    tries: (d) => [biggerBattery(d), dimmer(d), thickerBody(d, 50), largerBody(d, 100)],
  },
];
