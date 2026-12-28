import { describe, expect, it } from 'vitest';
import { roundUp } from './axis';
import { spread } from './hill';
import { meaningOf, replyOf } from './reply';
import { roundly } from './say';
import { cartonsFor, lotFor, placeOf } from './stack';

describe('the tickets on the shelf', () => {
  it('stay where they are while there is room', () => {
    expect(spread([0.3, 0.6], 0.15)).toEqual([0.3, 0.6]);
  });
  it('step aside for each other, and stay on the shelf', () => {
    for (const places of [
      [0.5, 0.51],
      [0.98, 1],
      [0, 0.02],
      [1, 0.4],
      [1, 1, 1],
      [0, 0, 0.1],
    ]) {
      const put = spread(places, 0.2);
      const order = places.map((at, i) => ({ at, i })).toSorted((a, b) => a.at - b.at);
      order.forEach(({ i }, n) => {
        expect(put[i]).toBeGreaterThanOrEqual(0.1 - 1e-9);
        expect(put[i]).toBeLessThanOrEqual(0.9 + 1e-9);
        const before = order[n - 1];
        if (before) expect(put[i]! - put[before.i]!).toBeGreaterThanOrEqual(0.2 - 1e-9);
      });
    }
  });
});

describe('the pile of cartons', () => {
  it('has a carton for a round number of phones, and never too many', () => {
    expect(lotFor(24_000)).toBe(1000);
    for (const most of [2000, 40_000, 900_000, 20_000_000])
      expect(cartonsFor(most, lotFor(most))).toBeLessThanOrEqual(36);
    expect(cartonsFor(1000, 5000)).toBe(1);
  });
  it('puts every carton in a place of its own, the lower layer first', () => {
    const places = Array.from({ length: 24 }, (_, i) => placeOf(i));
    const spots = places.map(({ x, y, z }) => [x, y, z].map(Math.round).join());
    expect(new Set(spots).size).toBe(24);
    places.forEach(({ y }, i) => i && expect(y).toBeGreaterThanOrEqual(places[i - 1]!.y));
  });
});

describe('figures that are guessed', () => {
  it('are written as roundly as they are known', () => {
    expect([9901, 743, 12].map(roundly)).toEqual([9900, 740, 10]);
    expect([4167, 3100, 900, 5000].map(roundUp)).toEqual([5000, 5000, 1000, 5000]);
  });
});

describe('what buyers say', () => {
  const word = (middle: number) => ({ low: middle - 0.1, middle, high: middle + 0.1 });
  it('fits what it means', () => {
    expect(meaningOf(word(0))).toContain('just as the reviewers');
    expect(meaningOf(word(-0.2))).toContain('0.2 worse');
    expect(meaningOf(word(0.1))).toContain('0.1 better');
    const said = [-0.2, 0, 0.2].map((by) => replyOf('power', word(by)));
    expect(new Set(said).size).toBe(3);
  });
});
