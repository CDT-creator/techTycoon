import type { Facts } from '../../design/engineering';
import { type BudgetId, thickestNeed, tightnessOf } from '../../design/engineering/budgets';
import { inline, mm } from '../../design/engineering/words';
import type { PhoneDesign } from '../../design/types';
import { factsOf } from '../../design/worked';
import { priceOf } from '../level';
import { tenth } from '../rounding';
import type { Cents, Job, Place } from '../types';
import { waysOut } from './waysOut';

/**
 * The first phone that works. What was drawn is one thing and what is built is another: every
 * budget turns out a little tighter than on paper. A design with room to spare does not notice.
 * In any other, the tightest budget becomes a question with three answers.
 */
export const REAL = 1.04;

/** Days that a part made to measure takes. */
const CURE_DAYS = 5;
/** Days for a new mould. The parts inside can be changed overnight, the shell cannot. */
const MOULD_DAYS = 6;

export interface WayOut {
  id: 'first' | 'second' | 'pay';
  /** "A battery of 1,000 mAh". */
  what: string;
  /** What stays as it was drawn. */
  keeps: string;
  /** The design after it, to try on the phone. The same design when money keeps it as it is. */
  design: PhoneDesign;
  days: number;
  money: Cents;
}
export interface Prototype {
  budget: BudgetId;
  /** How the budget stood on paper and how it came out, both in the unit of the budget. */
  drawn: { need: number; have: number; used: number };
  real: { need: number; have: number; used: number };
  /** "The prototype is 0.2 mm thicker than drawn." With room to spare it says so. */
  says: string;
  place: Place;
  /** Empty when the design passes as it is. */
  ways: WayOut[];
}

const PLACE: Record<BudgetId, Place> = {
  space: { at: 'lab', bench: 'power', page: 'battery' },
  thickness: { at: 'lab', bench: 'drawing', page: 'thickness' },
  heat: { at: 'lab', bench: 'core', page: 'cooling' },
  hours: { at: 'lab', bench: 'power', page: 'battery' },
};
const NBSP = '\u00a0';

const IN_THE_WAY: Record<keyof Facts['needs'], (f: Facts) => string> = {
  space: () => 'the battery',
  layers: () => 'the board under the screen',
  camera: (f) =>
    `the ${inline(f.lenses.reduce((a, b) => (b.depth > a.depth ? b : a)).name)} camera`,
  port: () => 'the charging port',
  socket: () => 'the headphone socket',
  stylus: () => 'the pen',
};

function trouble(id: BudgetId, f: Facts, need: number, have: number): string {
  const over = Math.max(0.1, tenth(need - have));
  switch (id) {
    case 'space':
      return `The parts came out ${over}${NBSP}cm³ larger than the room for them. The back does not close.`;
    case 'thickness':
      return `The prototype is ${mm(over)} thicker than drawn. What stands out is ${IN_THE_WAY[thickestNeed(f)](f)}.`;
    case 'heat':
      return `The ${f.chip.name} makes ${over}${NBSP}W more than the body gets rid of, so it slows down sooner than drawn.`;
    case 'hours':
      return `The prototype runs for ${tenth(f.hours / REAL)} hours. The shortest day that buyers accept has ${tenth(f.usual.day)}.`;
  }
}

/** What money does for each budget, so that the design can stay as it was drawn. */
const PAID: Record<BudgetId, string> = {
  space: 'A battery cell made to measure, folded round the board',
  thickness: 'Parts made to measure, planed down by the maker',
  heat: 'A copper bed made to measure, from the chip to the frame',
  hours: 'Two engineers who do nothing but hunt for wasted power',
};
const KEEPS: Record<BudgetId, string> = {
  space: 'Everything as it was drawn',
  thickness: 'The body and the parts as they were drawn',
  heat: 'The chip and the body as they were drawn',
  hours: 'The screen and the body as they were drawn',
};

/** The budget that decides, and whether reality has broken it. */
function tightestOf(design: PhoneDesign) {
  const [tightest] = tightnessOf(factsOf(design));
  return { ...tightest!, broken: tightest!.used * REAL > 1 + 1e-9 };
}

export function prototypeOf({ design, project }: Pick<Job, 'design' | 'project'>): Prototype {
  const f = factsOf(design);
  const { id, need, have, used, broken } = tightestOf(design);
  const real =
    id === 'hours'
      ? { need, have: have / REAL, used: used * REAL }
      : { need: need * REAL, have, used: used * REAL };
  const shape = { budget: id, drawn: { need, have, used }, real, place: PLACE[id] };
  if (!broken || project.cured === id)
    return {
      ...shape,
      ways: [],
      says: 'It works, it closes and it stays cool. Room to spare pays.',
    };
  const paid: WayOut = {
    id: 'pay',
    what: PAID[id],
    keeps: KEEPS[id],
    design,
    days: CURE_DAYS,
    money: priceOf('cure', design.year),
  };
  const [first, second] = waysOut(design, id).map(({ what, keeps, change }, i): WayOut => {
    const after = change(design);
    return {
      id: i ? 'second' : 'first',
      what,
      keeps,
      design: after,
      days: after.body === design.body ? 0 : MOULD_DAYS,
      money: 0,
    };
  });
  return {
    ...shape,
    says: trouble(id, f, real.need, real.have),
    ways: [first, second, paid].filter((way) => way !== undefined),
  };
}
