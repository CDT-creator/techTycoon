import { describe, expect, it } from 'vitest';
import { unitsFor } from '../../design/units';
import { addUp, finest, inSteps, sidesOf } from './rounding';

const total = (list: number[]) => Number(list.reduce((a, b) => a + b, 0).toFixed(4));

describe('parts of a sum', () => {
  it('add up to the rounded total, whichever way they round', () => {
    expect(addUp([33.4, 33.4, 33.2], 1)).toEqual([34, 33, 33]);
    expect(addUp([10.6, 10.6, 10.6], 1)).toEqual([11, 11, 10]);
    expect(addUp([0.15, -0.72, 0.264], 0.01)).toEqual([0.15, -0.72, 0.26]);
    expect(addUp([], 1)).toEqual([]);
    for (const step of [1, 0.1, 0.01, 2.835]) {
      const parts = [12.345, 6.789, -3.333, 0.04, 101.499];
      const sum = parts.reduce((a, b) => a + b, 0);
      expect(total(addUp(parts, step))).toBeCloseTo(inSteps(sum, step), 3);
      addUp(parts, step).forEach((n, i) => expect(Math.abs(n - parts[i]!)).toBeLessThan(step));
    }
  });
});

describe('what is needed and what there is', () => {
  it('never looks like enough when it is not', () => {
    expect(sidesOf(10.31, 10.28, 0.1)).toEqual([10.4, 10.3]);
    expect(sidesOf(10.28, 10.31, 0.1)).toEqual([10.3, 10.3]);
    expect(sidesOf(9, 8.4, 0.1)).toEqual([9, 8.4]);
    expect(sidesOf(8.4, 8.4, 0.1)).toEqual([8.4, 8.4]);
  });
  it('follows the units of the player', () => {
    expect(finest(unitsFor('metric')).thick).toBe(0.1);
    const u = unitsFor('imperial');
    const [need, have] = sidesOf(8.5, 8.4, finest(u).thick);
    expect([need, have].map(u.thick)).toEqual(['0.34\u00a0in', '0.33\u00a0in']);
  });
});
