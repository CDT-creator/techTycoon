import { describe, expect, it } from 'vitest';
import { bugRows } from '../bugs';
import { answerLab } from '../decide';
import { benchOf, type Game, startGame, untilStop, answered, take } from '../testing/play';
import { anyPhone, dice, middle, seedWhere } from '../testing/phones';
import { labSheetOf } from '../work/lab';
import { EACH_ROUND, MOST_FINDS, suspicions, trialsLeft, tryOut } from './own';
import { trialFor, TRIALS } from './sides';
import type { TrialId } from './types';

const inTheLab = (game: Game) => {
  let next = untilStop(game);
  while (benchOf(next).project.waits !== 'lab')
    next = untilStop(answered(next, benchOf(next).project.waits!, {}));
  return next;
};
const tried = (game: Game, id: TrialId) => {
  const result = tryOut(benchOf(game), id)!;
  return {
    found: result.found,
    game: { ...game, business: { ...game.business, project: result.project } },
  };
};

describe('a test of one’s own', () => {
  it('exists for every bug there is, and for each only one', () => {
    const strangers = bugRows.filter(([id]) => trialFor(id) === 'use').map(([id]) => id);
    // Whatever nobody has given a side falls to "use", so that list is written out here.
    expect(strangers.toSorted()).toEqual(
      `afterYou anyFinger blackOnBlack brotherFace codeTwice cutoutClock firstLast homeWeather lastRow
      lyingFace noticeBack paysTwice ribbonStuck typesAhead vegetables`
        .split(/\s+/)
        .toSorted(),
    );
    for (const trial of TRIALS) expect(bugRows.some(([id]) => trialFor(id) === trial)).toBe(true);
  });

  it('finds what hides on its side, which is mended then, and the range stays true', () => {
    const roll = dice(5);
    let finds = 0;
    for (let i = 0; i < 25; i++) {
      let game = inTheLab(startGame(anyPhone(roll), i + 1));
      const before = benchOf(game).project.bugs;
      for (const id of ['use', 'camera', 'game', 'day'] as const) {
        const next = tried(game, id);
        const { bugs } = benchOf(next.game).project;
        if (next.found.bug) {
          finds++;
          expect(trialFor(next.found.bug.id)).toBe(id);
          expect(before.hidden).toContain(next.found.bug.id);
        }
        expect(bugs.hidden.length).toBeGreaterThanOrEqual(bugs.guess.low);
        expect(bugs.hidden.length).toBeLessThanOrEqual(bugs.guess.high);
        game = next.game;
      }
      const { bugs, trials } = benchOf(game).project;
      expect(bugs.mended).toBe(trials!.finds);
      expect(bugs.hidden.length + trials!.finds).toBe(before.hidden.length);
      expect(bugs.open).toEqual(before.open);
      expect(trials!.finds).toBeLessThanOrEqual(MOST_FINDS);
    }
    expect(finds).toBeGreaterThan(12);
  });

  it('can be done four times in a round, once on each side, and only in the lab', () => {
    let game = inTheLab(startGame(middle(), 3));
    expect(trialsLeft(benchOf(game).project)).toBe(EACH_ROUND);
    for (const id of ['use', 'game', 'measure', 'day'] as const) game = tried(game, id).game;
    expect(trialsLeft(benchOf(game).project)).toBe(0);
    expect(tryOut(benchOf(game), 'song')).toBeNull();
    const again = inTheLab(take(game, answerLab(benchOf(game), 'round')));
    expect(trialsLeft(benchOf(again).project)).toBe(EACH_ROUND);
    expect(tryOut(benchOf(again), 'game')).not.toBeNull();
    const out = take(again, answerLab(benchOf(again), 'plan'));
    expect(tryOut(benchOf(out), 'game')).toBeNull();
  });

  it('leaves a further round in the lab worth its days', () => {
    // The luckiest player: a phone with four hidden bugs, and two of them found by hand.
    const seed = seedWhere(
      (s) => benchOf(inTheLab(startGame(middle(), s))).project.bugs.hidden.length === 4,
    );
    let game = inTheLab(startGame(middle(), seed));
    for (const id of benchOf(game).project.bugs.hidden.map(trialFor))
      if (tryOut(benchOf(game), id)) game = tried(game, id).game;
    const { choices } = labSheetOf(benchOf(game));
    const [plan, round] = ['plan', 'round'].map((id) => choices.find((c) => c.id === id)!);
    expect(round!.bugs.middle).toBeLessThan(plan!.bugs.middle);
    expect(round!.reliability - plan!.reliability).toBeGreaterThanOrEqual(0.3);
    const width = (c: typeof plan) => c!.score.high - c!.score.low;
    expect(width(round)).toBeLessThan(width(plan));
  });

  it('is told by the design where to look', () => {
    const phone = middle(2018);
    const { project } = benchOf(inTheLab(startGame(phone, 1)));
    const list = suspicions({ project, design: phone });
    expect(list.map((s) => s.trial)).toEqual(TRIALS);
    expect(list.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1);
    const camera = (lenses: string[]) => {
      const design = { ...phone, camera: { ...phone.camera, lenses } };
      return suspicions({ project, design }).find((s) => s.trial === 'camera')!.share;
    };
    expect(camera([phone.camera.lenses[0]!, 'ultra8', 'tele8', 'mono12'])).toBeGreaterThan(
      camera([phone.camera.lenses[0]!]),
    );
  });
});
