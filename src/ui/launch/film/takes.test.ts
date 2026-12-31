import { expect, it } from 'vitest';
import type { View } from '../../../three/view';
import {
  BEATS,
  boxTake,
  CLOSE,
  closeTake,
  closeUp,
  dawnTake,
  lengthOf,
  nameTake,
  rakeAt,
  valueAt,
  viewAt,
} from './takes';

const view: View = { yaw: -0.4, pitch: 0.15, distance: 40, x: 0, y: 1, aspect: 0.6 };
const takes = {
  dawn: dawnTake(view),
  first: closeTake(view, 0),
  second: closeTake(view, 1),
  box: boxTake(view),
  name: nameTake(view, { ...view, yaw: 0, distance: 46 }),
};
const STEP = 1 / 60;

it('has a beat for the dark, three for what the phone does best, one for its box and one for its name', () => {
  expect(BEATS).toHaveLength(7);
  expect(CLOSE.map(closeUp)).toEqual([0, 1, 2]);
  expect(closeUp('dawn')).toBe(-1);
});

it.each(Object.entries(takes))(
  'moves the camera in %s without a jump, and lets it rest',
  (_, take) => {
    let before = viewAt(take, 0);
    for (let time = STEP; time < lengthOf(take) + 1; time += STEP) {
      const now = viewAt(take, time);
      expect(Math.abs(now.yaw - before.yaw)).toBeLessThan(0.06);
      expect(Math.abs(now.distance - before.distance)).toBeLessThan(0.6);
      expect(now.distance).toBeGreaterThan(20);
      before = now;
    }
    const end = lengthOf(take);
    expect(viewAt(take, end + 5)).toEqual(viewAt(take, end));
  },
);

it('begins in the dark and ends in the light, with the lamps back in front', () => {
  for (const take of [takes.dawn, takes.first, takes.second, takes.box]) {
    expect(valueAt(take.light, 0)).toBe(0);
    expect(valueAt(take.light, 6)).toBeCloseTo(1, 1);
    expect(Math.abs(valueAt(take.sweep, 0))).toBeGreaterThan(1.5);
    expect(Math.abs(valueAt(take.sweep, 6))).toBeLessThan(0.35);
  }
  // The name comes without a cut: the light is on already.
  expect(valueAt(takes.name.light, 0)).toBe(1);
});

it('holds the lamp beside the back and close to it, and never over it', () => {
  const back = { yaw: Math.PI, pitch: 0, distance: 20, x: 0, y: 0 };
  const { rake } = closeTake(back, 0, true);
  // Half of a phone as wide as they come, at this distance.
  for (const time of [0.2, 3, 14]) {
    const [x, , z] = rakeAt(back, valueAt(rake!, time));
    expect(Math.abs(x)).toBeGreaterThan(4.2);
    expect(z).toBeLessThan(-1);
    expect(z).toBeGreaterThan(-4);
  }
});

it('comes to the first of its last views in time for the words', () => {
  for (const take of [takes.first, takes.second, takes.box, takes.name])
    expect(take.views.at(-1)!.at).toBeLessThanOrEqual(2.6);
});
