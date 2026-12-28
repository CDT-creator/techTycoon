import { dropsOf } from '../../design/engineering/scores/hand';
import { grams } from '../../design/engineering/words';
import { factsOf } from '../../design/worked';
import { type Bug, bugsIn } from '../bugs';
import { priceOf } from '../level';
import { outlookOf } from '../outlook';
import { LIKELY } from '../price/answers';
import { tenth } from '../rounding';
import type { Cents, Job, Place, Project, Range } from '../types';
import { guessNext, mendedPile } from './bugCount';
import { dropOf, type MeasuredId, offBy } from './measured';
import { delayed, hurried } from './schedule';

/** How much earlier a rushed phone is in the shops, and what another round takes. */
export const RUSH_DAYS = 10;
export const ROUND_DAYS = 8;
export const MOST_ROUNDS = 3;

/** One line of the lab sheet: a figure of the drawing board beside the same thing measured. */
export interface Measured {
  id: MeasuredId;
  name: string;
  drawn: string;
  measured: string;
  /** The measured figure as a number, and the mark it is held against: what the year is used to, or what is felt. */
  value: number;
  mark: number;
  /** What it means for a buyer, in a few words. */
  says: string;
  /** Points of the score it costs, or how close it is to costing some. The worst line has most. */
  worry: number;
  place: Place;
}

const NBSP = '\u00a0';

function measuredOn({ business, design }: Pick<Job, 'business' | 'design'>): Measured[] {
  const f = factsOf(design);
  const { usual, heat, hours, weight } = f;
  const off = (id: MeasuredId) => offBy(business.seed, design, id);
  const one = (n: number) => tenth(n).toFixed(1);
  const degrees = (n: number) => `${one(n)}${NBSP}°C`;
  const percent = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;
  const drop = dropOf(f);
  const usualDrop = 0.3 + usual.toughness * 1.9;
  const list: Measured[] = [
    {
      id: 'hours',
      name: 'Hours of use',
      drawn: `${one(hours)} h`,
      measured: `${one(hours * off('hours'))} h`,
      value: hours * off('hours'),
      mark: usual.hours,
      says:
        f.days < 1.05
          ? 'It gets through a day, and no further.'
          : f.days < 1.35
            ? 'It is tired by the evening.'
            : 'It goes to bed with something left.',
      worry: usual.hours / Math.max(hours, 0.1) - 0.95,
      place: { at: 'lab', bench: 'power', page: 'battery' },
    },
    {
      id: 'warm',
      name: 'Back after a long game',
      drawn: degrees(heat.skin),
      measured: degrees(heat.skin * (1 + (off('warm') - 1) / 2)),
      value: heat.skin * (1 + (off('warm') - 1) / 2),
      mark: 38,
      says:
        heat.skin <= 38
          ? 'Nobody will notice it.'
          : heat.skin <= 41
            ? 'Warm, like a cup that was forgotten.'
            : 'Hot enough for a remark.',
      worry: (heat.skin - 38) / 6,
      place: { at: 'lab', bench: 'core', page: 'cooling' },
    },
    {
      id: 'held',
      name: 'Speed held when warm',
      drawn: percent(heat.held),
      measured: percent(heat.held < 1 ? heat.held * off('held') : 1),
      value: Math.min(1, heat.held < 1 ? heat.held * off('held') : 1),
      mark: 0.9,
      says:
        heat.held >= 0.99
          ? `The ${f.chip.name} runs on as it began.`
          : heat.held >= 0.9
            ? 'Only a stopwatch would find it.'
            : 'Players will find it.',
      worry: (0.97 - heat.held) * 4,
      place: { at: 'lab', bench: 'core', page: 'chip' },
    },
    {
      id: 'weight',
      name: 'Weight',
      drawn: grams(weight),
      measured: grams(weight * (1 + (off('weight') - 1) / 2)),
      value: weight * (1 + (off('weight') - 1) / 2),
      mark: usual.weight,
      says:
        weight > usual.weight * 1.15
          ? 'A pocket knows that it is there.'
          : weight < usual.weight * 0.92
            ? 'Lighter than most.'
            : 'About what people are used to.',
      worry: (weight / usual.weight - 1.1) * 2,
      place: { at: 'lab', bench: 'drawing', page: 'size' },
    },
    {
      id: 'drop',
      name: 'Survives a fall of',
      drawn: `${one(drop)}${NBSP}m`,
      measured: `${one(drop * off('drop'))}${NBSP}m`,
      value: drop * off('drop'),
      mark: usualDrop,
      says:
        drop >= 1.6
          ? 'Off a shelf, onto stone.'
          : drop >= 1.1
            ? 'Out of a hand, onto stone.'
            : `Off a chair. The ${dropsOf(f).weakest} goes first.`,
      worry: (usualDrop - drop) * 0.8,
      place: { at: 'lab', bench: 'display', page: 'glass' },
    },
  ];
  return list;
}

/** One answer to "when is it ready?". */
export interface LabChoice {
  id: 'rush' | 'plan' | 'round';
  /** Days this moves the launch: below zero is sooner. */
  days: number;
  money: Cents;
  /** Bugs that will be in the phone on launch day. */
  bugs: Range;
  /** Points of Reliability, and of the whole score at the fair price, that follow. */
  reliability: number;
  score: Range;
  /** What makes that range wide, in points: the bugs nobody has found yet, and what buyers will say. */
  unsure: { bugs: number; buyers: number };
  /** Phones it would sell at that price, with the buyers that waiting costs or being early wins. */
  phones: Range;
}
export interface LabSheet {
  /** Rounds done so far, 1 to 3. */
  round: number;
  lines: Measured[];
  /** The line that worries the lab most. */
  worst: Measured;
  /** The bugs that have a name, the worst first. */
  known: Bug[];
  /** How many more there may be. */
  hidden: Range;
  mended: number;
  choices: LabChoice[];
}

/** The project as it would be after an answer, so that every figure comes from the same rules. */
function after(project: Project, id: LabChoice['id'], today: number): Project {
  const { bugs, rounds, stops } = project;
  if (id === 'rush') return { ...project, rushed: true, stops: hurried(stops, today, RUSH_DAYS) };
  if (id === 'plan') return { ...project, bugs: mendedPile(bugs) };
  const round = rounds + 1;
  return {
    ...project,
    rounds: round,
    bugs: { ...mendedPile(bugs), guess: guessNext(bugs, round) },
    stops: delayed(stops, today, ROUND_DAYS),
  };
}

export function labSheetOf(job: Job): LabSheet {
  const { business, project, design } = job;
  const lines = measuredOn(job);
  const ids: LabChoice['id'][] = [
    ...(project.rounds === 1 ? (['rush'] as const) : []),
    'plan',
    ...(project.rounds < MOST_ROUNDS ? (['round'] as const) : []),
  ];
  const choices = ids.map((id): LabChoice => {
    const then = after(project, id, business.day);
    const outlook = outlookOf({ ...job, project: then });
    const { guess, open } = then.bugs;
    const { price } = outlook.fair;
    const score = outlook.score(price);
    const given = outlook.marks(price);
    return {
      id,
      days: then.stops.launch - project.stops.launch,
      money: id === 'round' ? priceOf('test', project.year) : 0,
      bugs: {
        low: guess.low + open.length,
        middle: guess.middle + open.length,
        high: guess.high + open.length,
      },
      reliability: outlook.parts(price).reliability,
      score,
      unsure: {
        bugs: tenth(given.high - given.low),
        buyers: tenth(score.high - score.low - (given.high - given.low)),
      },
      phones: outlook.phones(price, LIKELY),
    };
  });
  return {
    round: project.rounds,
    lines,
    worst: lines.reduce((a, b) => (b.worry > a.worry ? b : a)),
    known: bugsIn(project.bugs.open, design),
    hidden: project.bugs.guess,
    mended: project.bugs.mended,
    choices,
  };
}
