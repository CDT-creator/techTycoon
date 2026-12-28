import { describe, expect, it } from 'vitest';
import { factsOf } from '../../design/worked';
import { answered, benchOf, startGame, untilStop } from '../testing/play';
import { anyPhone, dice, middle } from '../testing/phones';
import { labSheetOf } from '../work/lab';
import { climateLimits, fallLimit, SIDES_DOWN, waterLimit, wearLimit } from './limits';
import { breakOne, onTheRig, prototypePrice, type RigSetting } from './rig';

const inTheLab = (design = middle(2018), seed = 1) => {
  let game = untilStop(startGame(design, seed));
  while (benchOf(game).project.waits !== 'lab')
    game = untilStop(answered(game, benchOf(game).project.waits!, {}));
  return game;
};
const phones = Array.from(
  { length: 60 },
  (
    (roll) => () =>
      anyPhone(roll)
  )(dice(11)),
);

describe('the rig', () => {
  it('breaks a corner at the very height that the lab writes down', () => {
    const job = benchOf(inTheLab());
    const line = labSheetOf(job).lines.find((l) => l.id === 'drop')!;
    expect(line.measured).toContain(fallLimit(job.design, 1, 'corner').most.toFixed(1));
  });

  it('is kindest to nobody on a corner, and hardest on the part that lands', () => {
    for (const design of phones) {
      const [corner, ...flat] = SIDES_DOWN.map((side) => fallLimit(design, 1, side).most);
      for (const most of flat) expect(most).toBeGreaterThan(corner!);
    }
  });

  it('keeps every promise of a rating, however many openings there are', () => {
    for (const design of phones) {
      const { water } = design.inside;
      const minutes = waterLimit(design, 1).most;
      if (water === 'ip67' || water === 'ip68') expect(minutes).toBeGreaterThanOrEqual(30);
      else expect(minutes).toBeLessThan(5);
      expect(waterLimit(design, 3).most).toBeLessThanOrEqual(minutes);
      if (water === 'ip68') expect(waterLimit(design, 1.5).most).toBeGreaterThanOrEqual(30);
    }
  });

  it('is easier on a thick phone than on a thin one', () => {
    const [thin, thick] = [6, 9].map((thickness) => {
      const base = middle(2018);
      const design = { ...base, body: { ...base.body, thickness } };
      return onTheRig(design, 1, { test: 'bend', kilograms: 45 }).strain;
    });
    expect(thick!).toBeLessThan(thin!);
  });

  it('finds a winter and a summer that every phone survives, and some that none does', () => {
    for (const design of phones) {
      const at = (degrees: number) => onTheRig(design, 1, { test: 'climate', degrees }).held;
      expect([at(0), at(45), at(-40), at(90)]).toEqual([true, true, false, false]);
      const { cold, hot } = climateLimits(design);
      expect([at(cold.most), at(cold.most - 1)]).toEqual([true, false]);
      expect([at(hot.most), at(hot.most + 1)]).toEqual([true, false]);
      expect(wearLimit(design).most).toBeLessThan(80);
    }
  });

  it('costs one prototype each time, and remembers what it means for the box', () => {
    const { business, designs } = inTheLab();
    let job = benchOf({ business, designs, happenings: [] });
    const cash = business.money.cash;
    const go = (setting: RigSetting) => {
      const { business: after, result } = breakOne(job, setting)!;
      job = { ...job, business: after, project: after.project! };
      return result.held;
    };
    expect(go({ test: 'water', metres: 1, minutes: 20 })).toBe(true);
    expect(go({ test: 'water', metres: 1, minutes: 35 })).toBe(true);
    expect(go({ test: 'water', metres: 1, minutes: 90 })).toBe(false);
    expect(job.project.trials!.shown.water).toEqual({ held: 35, gave: 90 });
    // It fell softly. That is no proof for the stone of a pavement.
    go({ test: 'drop', metres: 1, side: 'back' });
    expect(job.project.trials!.shown.fall).toBeUndefined();
    expect(cash - job.business.money.cash).toBe(4 * prototypePrice(job.project));
    expect(job.project.sums.rig).toBe(-4 * prototypePrice(job.project));
    // And nothing about the plan has moved.
    expect(job.project.stops).toEqual(business.project!.stops);
    expect(factsOf(job.design)).toBe(
      factsOf(benchOf({ business, designs, happenings: [] }).design),
    );
  });
});
