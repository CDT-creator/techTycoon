import { describe, expect, it } from 'vitest';
import { limits } from '../../../design/engineering';
import { template } from '../../../design/templates';
import { YEARS } from '../../../design/years';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { readySizes, sizeIn } from './drawingSizes';

const byId = (year: number) => Object.fromEntries(readySizes({ year }).map((s) => [s.id, s]));

describe('ready-made sizes', () => {
  it('can all be set on the dials, in every year', () => {
    for (const year of YEARS)
      for (const size of readySizes({ year }))
        for (const key of ['width', 'height'] as const) {
          const { min, max, step } = limits[key];
          expect(size[key]).toBeGreaterThanOrEqual(min);
          expect(size[key]).toBeLessThanOrEqual(max);
          expect(size[key] % step).toBe(0);
        }
  });

  it('are what their names say, measured against the phones of the year', () => {
    for (const year of YEARS) {
      const { usual, top = usual, pocket, compact, large, slab } = byId(year);
      const rising = [pocket, compact, usual, top, large, slab].filter((s) => s !== undefined);
      const areas = rising.map((s) => s.width * s.height);
      expect(areas, `${year}`).toEqual([...areas].sort((a, b) => a - b));
      expect(compact!.height, `${year}`).toBeLessThan(usual!.height);
      expect(large!.height, `${year}`).toBeGreaterThan(top!.height);
    }
  });

  it('are all different', () => {
    for (const year of YEARS) {
      const sizes = readySizes({ year }).map((s) => `${s.width} x ${s.height}`);
      expect(new Set(sizes).size, `${year}`).toBe(sizes.length);
    }
  });

  it('leaves the great slabs to the years that had a screen for them', () => {
    const phone = template(2007, 'middle');
    for (const { width, height } of readySizes({ year: 2007 }))
      expect(factsOf(patch('body', { width, height })(phone)).screen.diagonal).toBeLessThan(4);
    expect(byId(2007).slab).toBeUndefined();
    expect(byId(2016).cinema).toBeUndefined();
    expect(readySizes({ year: 2020 })).toHaveLength(8);
  });

  it('knows which one a phone has, and when it has a size of its own', () => {
    const sizes = readySizes({ year: 2020 });
    const { width, height } = sizes[3]!;
    expect(sizeIn(sizes, { width, height })).toBe(sizes[3]!.id);
    expect(sizeIn(sizes, { width: 50.5, height: 170.5 })).toBe('');
  });
});
