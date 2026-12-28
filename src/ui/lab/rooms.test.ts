import { expect, it } from 'vitest';
import { partIn, rooms } from './rooms';

it('finds the place on the stage on screens of every shape', () => {
  const { product } = rooms.stage;
  // The player's phone is flatter than the picture, which loses a strip above and below.
  const flat = partIn(product!, { width: 947, height: 332 });
  expect(flat.left + flat.width / 2).toBeCloseTo(0.46 * 947, -1);
  expect(flat.top + flat.height).toBeLessThan(332 * 0.75);
  // On a computer it is taller, and loses its sides instead: the light stands almost in the middle.
  const tall = partIn(product!, { width: 1366, height: 768 });
  expect((tall.left + tall.width / 2) / 1366).toBeGreaterThan(0.46);
  expect((tall.left + tall.width / 2) / 1366).toBeLessThan(0.52);
});

it('fills a screen of its own shape', () => {
  expect(partIn([0, 0, 1, 1], { width: 1600, height: 740 })).toEqual({
    left: 0,
    top: 0,
    width: 1600,
    height: 740,
  });
});

it('keeps every part on the screen, however much of the picture is cut off', () => {
  for (const [width, height] of [
    [947, 332],
    [740, 340],
    [1366, 768],
    [1024, 768],
  ] as const)
    for (const { product, words = [] } of Object.values(rooms))
      for (const part of product ? [product, ...words] : words) {
        const lies = partIn(part, { width, height });
        expect(lies.left).toBeGreaterThanOrEqual(0);
        expect(lies.top).toBeGreaterThanOrEqual(0);
        expect(lies.left + lies.width).toBeLessThanOrEqual(width);
        expect(lies.top + lies.height).toBeLessThanOrEqual(height);
        expect(lies.width).toBeGreaterThan(150);
        expect(lies.height).toBeGreaterThan(150);
      }
});
