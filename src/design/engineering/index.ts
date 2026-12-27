import type { PhoneDesign } from '../types';
import { costOf } from './cost';
import { round, up } from './maths';
import { measure } from './measure';
import { problemsOf } from './problems';
import { batteryScore } from './scores/battery';
import { cameraScore } from './scores/camera';
import { extrasScore } from './scores/extras';
import { buildScore, comfortScore } from './scores/hand';
import { overallOf } from './scores/overall';
import { screenScore } from './scores/screen';
import { speedScore } from './scores/speed';
import { tastesOf } from './tastes';
import type { Figures } from './types';
import { workOf } from './work';

export { type Drinker, drinkersOf, type Flat, flatAt, minutesToFill } from './day';
export { limits } from './limits';
export { type Facts, measure, PORT_WATTS } from './measure';
export { LEAST_MARKUP } from './tastes';
export type { Figures, Problem, ProblemGroup, Reason, Score, ScoreId, Taste, Work } from './types';
export { type Typical, typical } from './typical';
export { article, duration, gigabytes, imperial, inline, listed } from './words';

/**
 * What a design would really be like: size, weight, cost, battery life, heat, and
 * scores with their reasons. Pure and fast enough to run on every slider move.
 *
 * `measure` turns a design into plain numbers once. Cost, scores and problems all
 * read those numbers, so they can never disagree with each other.
 */
export function figures(d: PhoneDesign): Figures {
  const f = measure(d);
  const cost = costOf(f);
  const scores = {
    speed: speedScore(f),
    screen: screenScore(f),
    camera: cameraScore(f),
    battery: batteryScore(f),
    build: buildScore(f),
    comfort: comfortScore(f),
    extras: extrasScore(f),
  };
  return {
    cost,
    work: workOf(f),
    weight: Math.round(f.weight),
    thinnest: up(Math.max(...Object.values(f.needs))),
    space: f.space,
    battery: { hours: round(f.hours, 1), days: round(f.days, 2) },
    heat: { held: round(f.heat.held, 3), skin: round(f.heat.skin, 1) },
    scores,
    overall: overallOf(scores, f),
    tastes: tastesOf(f, cost.total),
    problems: problemsOf(f),
  };
}
