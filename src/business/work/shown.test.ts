import { describe, expect, it } from 'vitest';
import { template } from '../../design/templates';
import { answerPrototype } from '../decide';
import { benchOf, startGame, untilStop, answerOnce, type Game } from '../testing/play';
import { labSheetOf } from './lab';
import { prototypeOf } from './prototype';
import { moved } from './schedule';

const middle = { ...template(2007, 'middle'), id: 'shown', stage: 'locked' as const };
/** The same company, taken on until a question of the given kind waits. */
function upTo(stop: 'prototype' | 'lab'): Game {
  let game = untilStop(startGame(middle, 5));
  while (benchOf(game).project.waits !== stop) game = untilStop(answerOnce(game));
  return game;
}

describe('what a stop has to show', () => {
  it('tries what this phone could have, and what is wrong comes last', () => {
    const { checks, budget, real, ways } = prototypeOf(benchOf(upTo('prototype')));
    expect(ways).toHaveLength(3);
    expect(checks).toHaveLength(4);
    expect(checks.map((c) => c.used)).toEqual(checks.map((c) => c.used).toSorted((a, b) => a - b));
    expect(checks.at(-1)!.id).toBe(budget);
    expect(checks.at(-1)!.used).toBeCloseTo(real.need / real.have, 6);
    // All the others hold, or the list would say two things at once.
    for (const { used } of checks.slice(0, -1)) expect(used).toBeLessThanOrEqual(1);
  });

  it('moves the dates exactly as the answer will', () => {
    const job = benchOf(upTo('prototype'));
    for (const way of prototypeOf(job).ways) {
      const { business } = answerPrototype(job, way.id)!;
      expect(moved(job.project.stops, job.business.day, way.days)).toEqual(business.project!.stops);
    }
    const lab = benchOf(upTo('lab'));
    for (const { days } of labSheetOf(lab).choices) {
      const stops = moved(lab.project.stops, lab.business.day, days);
      expect(stops.launch - lab.project.stops.launch).toBe(days);
      expect(stops.prototype).toBe(lab.project.stops.prototype);
    }
  });

  it('says what makes a forecast wide, and the two reasons add up to all of it', () => {
    const { choices } = labSheetOf(benchOf(upTo('lab')));
    for (const { score, unsure } of choices)
      expect(unsure.bugs + unsure.buyers).toBeCloseTo(score.high - score.low, 5);
    const [plan, round] = (['plan', 'round'] as const).map((id) =>
      choices.find((c) => c.id === id)!,
    );
    expect(round!.unsure.bugs).toBeLessThan(plan!.unsure.bugs);
    expect(round!.unsure.buyers).toBe(plan!.unsure.buyers);
  });

  it('measures close to what was drawn, on the scale of the mark beside it', () => {
    for (const { value, mark, id } of labSheetOf(benchOf(upTo('lab'))).lines) {
      expect(value, id).toBeGreaterThan(0);
      expect(value / mark, id).toBeGreaterThan(0.4);
      expect(value / mark, id).toBeLessThan(2.5);
    }
  });
});
