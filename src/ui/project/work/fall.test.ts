import { describe, expect, it } from 'vitest';
import { fallAt, LANDS, LIFTS } from './fall';

describe('the fall in the test lab', () => {
  it('is lifted from where it stands, never goes through the floor, and ends upright', () => {
    expect(fallAt(-LIFTS).up).toBe(0);
    expect(fallAt(-9).up).toBe(0);
    expect(fallAt(0).up).toBeGreaterThan(18);
    for (let t = 0; t < 3; t += 0.01) expect(fallAt(t).up).toBeGreaterThanOrEqual(-1e-9);
    expect(fallAt(3)).toEqual({ up: 0, tilt: 0, over: true });
  });

  it('moves without a jump, also where it lands', () => {
    for (let t = -LIFTS; t < 1.4; t += 0.01) {
      const [was, is] = [fallAt(t - 0.01), fallAt(t)];
      expect(Math.abs(is.up - was.up)).toBeLessThan(1.15);
      expect(Math.abs(is.tilt - was.tilt)).toBeLessThan(0.05);
    }
    expect(fallAt(LANDS - 0.001).up).toBeLessThan(0.2);
  });
});
