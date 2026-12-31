import { expect, it } from 'vitest';
import { gainOf } from '../../../business';
import { buyers } from '../../../design/buyers';
import { template } from '../../../design/templates';
import { gainsOf, percent } from './gains';

it('writes what each line adds, so that the lines come to the total', () => {
  for (const { id: aim } of buyers)
    for (const year of [2007, 2014, 2024]) {
      const plain = { ...template(year, 'middle'), aim };
      const claims = [
        { kind: 'hours' as const, value: 14 },
        { kind: 'fall' as const, value: 2.1 },
        { kind: 'water' as const, value: 30 },
      ];
      const design = { ...plain, box: { ...plain.box, claims } };
      const lines = [...gainsOf(design).values()];
      const sum = lines.reduce((all, gain) => all + Number.parseFloat(percent(gain)), 0);
      expect(sum).toBeCloseTo(Number.parseFloat(percent(gainOf(design, aim))), 5);
      expect(lines.every((gain) => gain >= 0)).toBe(true);
    }
});
