import { describe, expect, it } from 'vitest';
import { limits } from '../../../design/engineering';
import { YEARS } from '../../../design/years';
import { readySizes, sizeIn } from './drawingSizes';

describe('ready-made sizes', () => {
  it('can all be set on the dials, in every year', () => {
    for (const year of YEARS)
      for (const size of readySizes(year))
        for (const key of ['width', 'height'] as const) {
          const { min, max, step } = limits[key];
          expect(size[key]).toBeGreaterThanOrEqual(min);
          expect(size[key]).toBeLessThanOrEqual(max);
          expect(size[key] % step).toBe(0);
        }
  });

  it('knows which one a phone has, and when it has a size of its own', () => {
    const sizes = readySizes(2020);
    const body = { thickness: 8, radius: 10, profile: 'flat', backCurve: 0 } as const;
    const { width, height } = sizes[3]!;
    expect(sizeIn(sizes, { ...body, width, height })).toBe(sizes[3]!.id);
    expect(sizeIn(sizes, { ...body, width: 50.5, height: 170.5 })).toBe('');
  });
});
