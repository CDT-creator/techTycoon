import { limits, type ScoreId } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import type { unitsFor } from '../../design/units';
import { scoreNames } from '../../device/phones';
import { measure, money } from '../../kit';
import type { ReadoutId } from '../Readouts';
import { finest } from './budgets';
import { type Move, type MoveKind, moveKinds, movesOf } from './moves';
import { called, fitFor, MOST_FIT } from './people';

type Units = ReturnType<typeof unitsFor>;

/** One change that would help, with what it gives and what it takes, in words. */
export interface Help extends Move {
  /** "would free 1.2 cm³" */
  gives: string;
  /** "It costs $3.10 more and weighs 4 g more." */
  takes: string;
}

/** Something about a phone that can get better. */
interface Goal {
  /** More is better. */
  value(d: PhoneDesign): number;
  /** An improvement worth getting up for. Several of them are worth paying for. */
  step(d: PhoneDesign): number;
  /** The smallest one that shows in the words. */
  least(u: Units): number;
  /** The best there is. Getting there counts, however little is missing. */
  most?: number;
  /** Where to look, for a score that only a few things make. Everything else is looked for everywhere. */
  kinds?: MoveKind[];
  /** What follows from the change by itself. */
  finish?(d: PhoneDesign): PhoneDesign;
  says(by: number, after: number, u: Units): string;
}

/** The body as thin as the parts allow. */
const slim = (d: PhoneDesign): PhoneDesign => ({
  ...d,
  body: { ...d.body, thickness: Math.max(limits.thickness.min, figuresOf(d).thinnest) },
});

const goals: Record<ReadoutId, Goal> = {
  hours: {
    value: (d) => figuresOf(d).battery.hours,
    step: (d) => factsOf(d).usual.hours * 0.08,
    least: () => 0.1,
    says: (by) => `would add ${measure(by, 0.1, 'hours')}`,
  },
  weight: {
    value: (d) => -figuresOf(d).weight,
    step: () => 7,
    least: (u) => finest(u).weight,
    says: (by, _, u) => `would take off ${u.weight(by)}`,
  },
  thickness: {
    // A phone that is too thin for its parts counts as thick as it would have to be.
    value: (d) => -Math.max(d.body.thickness, figuresOf(d).thinnest),
    step: () => 0.3,
    least: (u) => finest(u).thick,
    finish: slim,
    says: (_, after, u) => `would make it ${u.thick(-after)} thick`,
  },
  heat: {
    value: (d) => -figuresOf(d).heat.skin,
    step: () => 2,
    least: () => 0.5,
    says: (by) => `would keep the back ${measure(by, 1, '°C')} cooler`,
  },
  speed: {
    value: (d) => Math.round(figuresOf(d).heat.held * 100),
    step: () => 5,
    least: () => 1,
    most: 100,
    says: (_, after) => `would hold ${after}% of its speed`,
  },
  space: {
    value: (d) => figuresOf(d).space.total - figuresOf(d).space.used,
    step: (d) => figuresOf(d).space.total * 0.03,
    least: () => 0.1,
    says: (by) => `would free ${measure(by, 0.1, 'cm³')}`,
  },
  cost: {
    value: (d) => -figuresOf(d).cost.total,
    step: (d) => figuresOf(d).cost.total * 0.03,
    least: () => 0.1,
    says: (by) => `would save ${money(by)}`,
  },
};

const RAISES: Record<ScoreId, MoveKind[]> = {
  speed: ['chip', 'cooling', 'ram', 'resolution'],
  screen: ['panel', 'resolution', 'refresh', 'brightness', 'glass'],
  camera: ['lens', 'lenses', 'bump', 'flash'],
  battery: ['battery', 'charge', 'refresh', 'brightness', 'chip', 'panel'],
  build: ['frame', 'back', 'water', 'glass', 'thickness'],
  comfort: ['thickness', 'width', 'corners', 'battery', 'back', 'frame'],
  extras: ['unlock', 'speakers', 'support', 'modem', 'card', 'openBack', 'radio'],
};
const scoreGoal = (score: ScoreId): Goal => ({
  value: (d) => figuresOf(d).scores[score].value,
  step: () => 4,
  least: () => 3,
  kinds: RAISES[score],
  says: (_, after) => `would raise the ${score} score to ${after}`,
});

/** How well it suits the people it is for, everything they mind included. */
const fitGoal: Goal = {
  value: (d) => fitFor(d, d.aim).exact,
  step: () => 0.1,
  least: () => 0.06,
  says: (_, after) => `would raise the fit to ${Math.min(MOST_FIT, Math.max(0, after)).toFixed(1)}`,
};

const stopsOf = (d: PhoneDesign, level: 'stop' | 'warn') =>
  figuresOf(d)
    .problems.filter((p) => p.level === level)
    .map((p) => p.title);

/** What a change gains, in steps of the goal. */
function gainOf(d: PhoneDesign, next: PhoneDesign, goal: Goal, u: Units): number {
  const [before, after] = [goal.value(d), goal.value(next)];
  const by = after - before;
  // Free of the dust that comes of taking one figure from another.
  if (by < goal.least(u) - 1e-6) return 0;
  const steps = by / goal.step(d);
  return goal.most !== undefined && after >= goal.most ? Math.max(1, steps) : steps;
}

/** How good a trade is: what it gains, less what the buyers and the purse lose by it. */
function worth(d: PhoneDesign, next: PhoneDesign, gain: number): number {
  if (!gain) return -Infinity;
  const known = stopsOf(d, 'stop');
  if (stopsOf(next, 'stop').some((title) => !known.includes(title))) return -Infinity;
  const grumbles = stopsOf(next, 'warn').length - stopsOf(d, 'warn').length;
  const [before, after] = [figuresOf(d).cost.total, figuresOf(next).cost.total];
  const dearer = Math.max(0, after - before) / (before * 0.05);
  const lost = Math.max(0, fitGoal.value(d) - fitGoal.value(next));
  // Twice as much is not twice as good, or the answer would always be the largest battery.
  return Math.min(gain, Math.sqrt(gain)) - lost * 7 - dearer - grumbles * 1.5;
}

/** From here on, in steps, a gain is worth getting up for. */
const WORTH_IT = 0.6;

/** The figure or the score the question was about. It is not mentioned again. */
interface Apart {
  figure?: ReadoutId;
  score?: ScoreId;
}

/** What else changes for the worse, the two things that matter most. */
function takesOf(d: PhoneDesign, next: PhoneDesign, u: Units, apart: Apart): string {
  const [a, b] = [figuresOf(d), figuresOf(next)];
  const { figure, score } = apart;
  const more = (n: number, least: number, text: string) => n >= least && text;
  const falls = fitFor(next, d.aim)
    .lines.map((line) => ({ ...line, by: a.scores[line.score].value - line.ours }))
    .filter((line) => line.score !== score && line.by >= 2)
    .sort((p, q) => q.by * q.weight - p.by * p.weight)
    .slice(0, 1)
    .map(
      (l) =>
        `the ${scoreNames[l.score].toLowerCase()} score falls from ${l.ours + l.by} to ${l.ours}`,
    );
  const cost = b.cost.total - a.cost.total;
  const likes = (phone: PhoneDesign) =>
    fitFor(phone, d.aim).tastes.reduce((sum, { effect }) => sum + effect, 0);
  const list = [
    figure !== 'cost' && more(cost, 0.5, `it costs ${money(cost)} more`),
    ...falls,
    more(likes(d) - likes(next), 0.05, `${called(d.aim)} like it less`),
    figure !== 'hours' &&
      more(
        a.battery.hours - b.battery.hours,
        0.4,
        `it lasts ${measure(a.battery.hours - b.battery.hours, 0.1, 'hours')} less`,
      ),
    figure !== 'weight' &&
      more(b.weight - a.weight, 3, `it weighs ${u.weight(b.weight - a.weight)} more`),
  ].filter((text) => text !== false);
  const [first, second] = list;
  if (!first) return 'Nothing else suffers by enough to notice.';
  return `${first[0]!.toUpperCase()}${first.slice(1)}${second ? `, and ${second}` : ''}.`;
}

function bestOf(d: PhoneDesign, goal: Goal, apart: Apart, u: Units, most: number): Help[] {
  const { finish } = goal;
  const good = movesOf(d, goal.kinds ?? moveKinds, u)
    .map((move) => (finish ? { ...move, apply: (p: PhoneDesign) => finish(move.apply(p)) } : move))
    .map((move) => ({ move, next: move.apply(d) }))
    .map((m) => ({ ...m, gain: gainOf(d, m.next, goal, u) }))
    .map((m) => ({ ...m, worth: worth(d, m.next, m.gain) }))
    .filter((m) => m.worth > 0)
    .sort((a, b) => b.worth - a.worth);
  // Trifles only where there is nothing better, or the page would say that nothing helps at all.
  const large = good.filter((m) => m.gain >= WORTH_IT);
  const ranked = large.length ? large : good;
  // Two answers of the same kind are one answer.
  const picked = ranked.filter(
    (m, i) => ranked.findIndex((n) => n.move.kind === m.move.kind) === i,
  );
  return picked.slice(0, most).map(({ move, next }) => {
    const after = goal.value(next);
    return {
      ...move,
      gives: goal.says(after - goal.value(d), after, u),
      takes: takesOf(d, next, u, apart),
    };
  });
}

/** The one or two changes that would do most for a figure of this phone, fairest trade first. */
export const helpsFor = (id: ReadoutId, d: PhoneDesign, u: Units, most = 2) =>
  bestOf(d, goals[id], { figure: id }, u, most);
/** The change that would do most for the fit as a whole. */
export const raisesFit = (d: PhoneDesign, u: Units) => bestOf(d, fitGoal, {}, u, 1)[0];
/** The same for one of the seven scores. */
export const raises = (score: ScoreId, d: PhoneDesign, u: Units, most = 1) =>
  bestOf(d, scoreGoal(score), { score }, u, most);
