import { expect, it } from 'vitest';
import { placesIn } from './place';

it.each([
  [844, 390],
  [900, 400],
  [740, 340],
  [997, 448],
  [1280, 720],
  [1024, 768],
  [820, 1180],
])('has room for the phone and the shelf at %s by %s', (width, height) => {
  const { foot, shelf } = placesIn({ width, height });
  expect(foot.x).toBeGreaterThan(width * 0.3);
  expect(foot.y).toBeGreaterThan(height * 0.55);
  // Under it there have to be buttons.
  expect(height - foot.y).toBeGreaterThan(130);
  expect(shelf.room).toBeGreaterThan(60);
  expect(shelf.y).toBeGreaterThan(shelf.room);
  expect(shelf.left).toBeGreaterThan(foot.x);
  expect(shelf.width).toBeGreaterThan(160);
  expect(shelf.left + shelf.width).toBeLessThanOrEqual(width);
});
