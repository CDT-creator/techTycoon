import { describe, expect, it } from 'vitest';
import { klasses, template } from '../../../design/templates';
import { YEARS } from '../../../design/years';
import { tooNewFor } from '../../design/backdate';
import { unitsFor } from '../../design/units';
import { moveKinds, movesOf } from './moves';

describe('moves worth trying', () => {
  it.each(YEARS)('never take a part that is still to come, on any day of %i', (year) => {
    for (const day of ['01-01', '04-10', '08-01', '12-31'])
      for (const klass of klasses) {
        const phone = template(year, klass, day);
        const moves = movesOf(phone, moveKinds, unitsFor('metric'));
        expect(moves.length).toBeGreaterThan(20);
        for (const { what, apply } of moves)
          expect(tooNewFor(apply(phone), phone), `${year}-${day} ${what}`).toEqual([]);
      }
  });
});
