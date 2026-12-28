import type { Shelves } from '../../design/days';
import type { Score, ScoreId } from '../../design/engineering';
import { fitFor } from '../../design/suits';
import type { BuyerId, PhoneDesign } from '../../design/types';
import { figuresOf } from '../../design/worked';
import {
  bugPoints,
  FAULT_POINTS,
  heatPoints,
  mistrustPoints,
  MOST,
  scoreOf,
  testPoints,
  valueAt,
} from '../points';
import { hundredth, tenth } from '../rounding';
import type { Line, Place, ScoreParts } from '../types';
import { called } from '../words';
import { faultName } from '../work/faults';
import { boxLines } from './boxPart';
import { firstLines } from './first';
import { looksFor } from './looks';
import { PLACE_OF, SCORE_WORD } from './places';

/** What the reviewers have in their hands. */
export interface Reviewed {
  design: PhoneDesign;
  /** The shops on the day it comes out. Whether it is first with anything is judged there. */
  shop: Shelves;
  group: BuyerId;
  /** Dollars, and what they would find fair. */
  price: number;
  fair: number;
  /** Bugs that are left in it. */
  bugs: number;
  rounds: number;
  /** A factory fault that was shipped, by id. */
  fault: string | null;
  /** Fans of the company. A mark on the box needs them. */
  fans: number;
  /** How closely they look, since a box of this maker promised too much. */
  mistrust?: number;
}

export interface PartVerdict {
  id: keyof ScoreParts;
  name: string;
  value: number;
  most: number;
  /** They add up to `value`, to the last hundredth. */
  lines: Line[];
  /** The one line that did most harm, or most good where nothing did any. */
  cause: Line;
}
export interface Verdict {
  score: number;
  parts: Record<keyof ScoreParts, PartVerdict>;
}

const sum = (lines: Line[]) => hundredth(lines.reduce((total, { effect }) => total + effect, 0));

function part(id: keyof ScoreParts, name: string, value: number, lines: Line[]): PartVerdict {
  const exact = sum(lines);
  // Fit is written to one decimal and stops at four, so the last line says where the rest went.
  const all =
    exact === value
      ? lines
      : [
          ...lines,
          {
            text: Math.abs(exact - value) <= 0.05 ? 'Written to one decimal.' : 'It stops there.',
            effect: hundredth(value - exact),
          },
        ];
  const told = lines.filter((l) => l.place);
  const worst = told.reduce((a, b) => (b.effect < a.effect ? b : a), told[0] ?? lines[0]!);
  const best = told.reduce((a, b) => (b.effect > a.effect ? b : a), worst);
  return { id, name, value, most: MOST[id], lines: all, cause: worst.effect < 0 ? worst : best };
}

/** Points of Fit when every wish is met exactly. */
const WISHES_MET = 3;

/**
 * The reason a reviewer would give for a score. Where it falls short that is what drags it down, if
 * something does. Where nothing does, the main part is simply not good enough, and it brings most
 * of the points there are.
 */
function why({ reasons }: Score, id: ScoreId, gap: number): string {
  const most = reasons.reduce((a, b) => (b.effect > a.effect ? b : a));
  if (gap <= 0) return most.text;
  const least = reasons.reduce((a, b) => (b.effect < a.effect ? b : a));
  return id === 'extras' || -least.effect >= gap / 3 ? least.text : most.text;
}

function fitPart({ design, group }: Reviewed): PartVerdict {
  const fit = fitFor(design, group);
  const { scores } = figuresOf(design);
  const lines = fit.lines
    .toSorted((a, b) => a.effect - b.effect)
    .map(({ score, ours, wanted, effect }): Line => {
      const gap = `${ours} for ${SCORE_WORD[score]}, and they ask for ${wanted}.`;
      return {
        text: `${gap} ${why(scores[score], score, wanted - ours)}`,
        effect,
        place: PLACE_OF[score],
      };
    });
  const start = `Every wish of ${called(group)} met.`;
  return part('fit', 'Fit', fit.value, [
    { text: start, effect: WISHES_MET },
    ...lines,
    ...fit.tastes.map(({ text, effect }): Line => ({ text, effect })),
  ]);
}

function valuePart({ price, fair }: Reviewed): PartVerdict {
  const value = valueAt(price, fair);
  const by = Math.round((price / fair - 1) * 100);
  const place: Place = { at: 'price' };
  const at = `$${price} against a fair price of $${fair}`;
  if (value === MOST.value)
    return part('value', 'Value', value, [
      { text: by < 0 ? `${at}, ${-by}% less.` : `${at}.`, effect: value, place },
    ]);
  return part('value', 'Value', value, [
    { text: 'A price nobody could call unfair.', effect: MOST.value },
    { text: `${at}, ${by}% more.`, effect: hundredth(value - MOST.value), place },
  ]);
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const ROUNDS = ['No round', 'One round', 'Two rounds', 'Three rounds'];

function reliabilityPart({ design, bugs, rounds, fault, mistrust }: Reviewed): PartVerdict {
  const { heat } = figuresOf(design);
  const tests: Place = { at: 'tests' };
  const many = COUNT[bugs] ?? `${bugs}`;
  const held = Math.round(heat.held * 100);
  const warm = `${heat.skin}\u00a0°C at the back, and it holds ${held}% of its speed.`;
  const [bugWorth, heatWorth] = [bugPoints(bugs), heatPoints(heat)];
  const lines: Line[] = [
    { text: 'A phone without a bug.', effect: 1 },
    ...(bugs
      ? [
          {
            text: `${many} ${bugs === 1 ? 'bug was' : 'bugs were'} left in it.`,
            effect: hundredth(bugWorth - 1),
            place: tests,
          },
        ]
      : []),
    { text: 'A phone that stays cool.', effect: 0.5 },
    ...(heatWorth < 0.5
      ? [
          {
            text: warm,
            effect: hundredth(heatWorth - 0.5),
            place: { at: 'lab', bench: 'core', page: 'cooling' } as Place,
          },
        ]
      : []),
    {
      text: `${ROUNDS[Math.min(3, rounds)]} in the test lab.`,
      effect: testPoints(rounds),
      place: tests,
    },
    ...(fault
      ? [
          {
            text: `Shipped as it came: ${faultName(fault)}.`,
            effect: -FAULT_POINTS,
            place: { at: 'factory' } as Place,
          },
        ]
      : []),
    ...(mistrust
      ? [
          {
            text: 'The last box of this maker promised too much, so they looked twice.',
            effect: -mistrustPoints(mistrust),
          },
        ]
      : []),
  ];
  return part('reliability', 'Reliability', tenth(Math.max(0, sum(lines))), lines);
}

function designPart({ design, shop, group, fans }: Reviewed): PartVerdict {
  const lines = [
    ...looksFor(design, group),
    ...boxLines(design, fans),
    ...firstLines(design, shop),
  ];
  return part('design', 'Design', tenth(sum(lines)), lines);
}

/** The whole verdict, every part with the lines of its sum. */
export function verdictOn(phone: Reviewed): Verdict {
  const parts = {
    fit: fitPart(phone),
    value: valuePart(phone),
    reliability: reliabilityPart(phone),
    design: designPart(phone),
  };
  return { score: scoreOf(pointsOf(parts)), parts };
}

/** Only the numbers, as they are saved. */
export const pointsOf = (parts: Verdict['parts']): ScoreParts => ({
  fit: parts.fit.value,
  value: parts.value.value,
  reliability: parts.reliability.value,
  design: parts.design.value,
});
