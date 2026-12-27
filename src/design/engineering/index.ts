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
import type { Figures } from './types';

export { limits } from './limits';
export { type Facts, measure } from './measure';
export type { Figures, Problem, ProblemGroup, Reason, Score, ScoreId } from './types';
export { type Typical, typical } from './typical';

/**
 * What a design would really be like: size, weight, cost, battery life, heat, and
 * scores with their reasons. Pure and fast enough to run on every slider move.
 *
 * `measure` turns a design into plain numbers once. Cost, scores and problems all
 * read those numbers, so they can never disagree with each other.
 */
export function figures(d: PhoneDesign): Figures {
  const f = measure(d);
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
    cost: costOf(f),
    weight: Math.round(f.weight),
    thinnest: up(Math.max(...Object.values(f.needs))),
    space: f.space,
    battery: { hours: round(f.hours, 1) },
    heat: { held: round(f.heat.held, 3), skin: round(f.heat.skin, 1) },
    scores,
    overall: overallOf(scores, f.year),
    problems: problemsOf(f),
  };
}
