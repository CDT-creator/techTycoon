import { expect, it } from 'vitest';
import { pileOf } from './cartonPile';

it('stacks a carton for every thousand phones, a started one included', () => {
  expect(pileOf(14_000)).toEqual({ each: 1000, wide: 4, rows: [4, 4, 4, 2] });
  expect(pileOf(1000)).toEqual({ each: 1000, wide: 1, rows: [1] });
  expect(pileOf(2100)).toEqual({ each: 1000, wide: 3, rows: [3] });
});

it('puts more into a carton before the pile grows through the roof', () => {
  for (const units of [16_001, 48_000, 200_000, 3_000_000]) {
    const { each, rows } = pileOf(units);
    const cartons = rows.reduce((a, b) => a + b, 0);
    expect(cartons).toBeLessThanOrEqual(16);
    expect(cartons * each).toBeGreaterThanOrEqual(units);
    expect((cartons - 1) * each).toBeLessThan(units);
  }
});
