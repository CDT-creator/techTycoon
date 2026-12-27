import { expect, it } from 'vitest';
import { Sharpness } from './sharpness';

/** Turns the phone for a while, at so many milliseconds a picture. */
function turn(sharpness: Sharpness, ms: number, pictures: number, from: number): number {
  let now = from;
  for (let i = 0; i < pictures; i++) sharpness.timed(ms, (now += ms));
  return now;
}

it('gives up sharpness as soon as turning stutters, but never below one pixel for one', () => {
  const sharpness = new Sharpness(2);
  turn(sharpness, 40, 40, 0);
  expect(sharpness.ratio).toBe(1.75);
  turn(sharpness, 40, 4000, 2000);
  expect(sharpness.ratio).toBe(1);
});

it('gets it back once the device runs well again', () => {
  const sharpness = new Sharpness(2);
  const now = turn(sharpness, 40, 80, 0);
  expect(sharpness.ratio).toBe(1.5);
  // Well, but not for long enough yet.
  const later = turn(sharpness, 16.7, 400, now);
  expect(sharpness.ratio).toBe(1.5);
  turn(sharpness, 16.7, 40 * 60 * 10, later);
  expect(sharpness.ratio).toBe(2);
});

it('waits longer each time that was too much', () => {
  const sharpness = new Sharpness(1.25);
  let now = 0;
  const changes: number[] = [];
  let was = sharpness.ratio;
  // A phone that manages one pixel for one, and stutters at anything more.
  for (let i = 0; i < 80_000; i++) {
    const ms = sharpness.ratio > 1 ? 40 : 16.7;
    sharpness.timed(ms, (now += ms));
    if (sharpness.ratio > was) changes.push(now);
    was = sharpness.ratio;
  }
  const waits = changes.slice(1).map((at, i) => at - changes[i]!);
  expect(waits.length).toBeGreaterThan(1);
  expect(waits.every((wait, i) => !i || wait > waits[i - 1]! * 1.5)).toBe(true);
});
