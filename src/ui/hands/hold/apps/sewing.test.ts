import { describe, expect, it } from 'vitest';
import { begin, FRESH, holesOf, NEEDLES, sew, type Sewing } from './sewing';

function dice(seed: number) {
  let n = seed;
  return () => (n = (n * 16807 + 11) % 2147483647) / 2147483647;
}
/** Somebody who always aims at the nearest hole of the next button, as late as the phone lets them. */
function play(frames: number, late: number, seconds: number, seed = 5) {
  const roll = dice(seed);
  let game = begin(roll);
  const wishes: number[] = [];
  const lag = Math.round(late * frames);
  for (let i = 0; i < seconds * frames && !game.over; i++) {
    wishes.push(aim(game));
    [game] = sew({ ...game, goal: wishes[Math.max(0, i - lag)]! }, 1 / frames, roll);
  }
  return game;
}
const aim = ({ buttons, run, time, y }: Sewing) => {
  const next = buttons.find((b) => b.state === 'free' && b.at > run)!;
  return holesOf(next, time).reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
};

describe('Buttonhole', () => {
  it('can be played for a while by a good hand, on a slow phone as well', () => {
    expect(play(120, 0.03, 40).sewn).toBeGreaterThan(25);
    expect(play(20, 0.19, 40).sewn).toBeGreaterThan(8);
  });

  it('ends after three misses when nobody touches it', () => {
    const roll = dice(3);
    let game = begin(roll);
    let time = 0;
    for (; !game.over && time < 60; time += 1 / 60) [game] = sew(game, 1 / 60, roll);
    expect(game.over).toBe(true);
    expect(game.needles).toBe(0);
    expect(game.buttons.filter((b) => b.state === 'missed').length).toBeLessThanOrEqual(NEEDLES);
  });

  it('gives a needle back for a long clean run, and never more than three', () => {
    const roll = dice(9);
    let game: Sewing = { ...begin(roll), needles: 1 };
    let fresh = 0;
    while (game.sewn < FRESH * 2 && !game.over) {
      const [next, news] = sew({ ...game, goal: aim(game), y: aim(game) }, 1 / 120, roll);
      fresh += news.filter((n) => n.what === 'needle').length;
      game = next;
    }
    expect(fresh).toBe(2);
    expect(game.needles).toBe(3);
  });

  it('asks where the needle was, however few pictures there are', () => {
    // One long step over a button is the same as many short ones.
    const roll = dice(1);
    const start = begin(roll);
    const [first] = start.buttons;
    const hole = holesOf(first!, 0)[0]!;
    const near = { ...start, run: first!.at - 5, y: hole, goal: hole };
    const [, news] = sew(near, 0.2, roll);
    expect(news.map((n) => n.what)).toEqual(['clean']);
  });
});
