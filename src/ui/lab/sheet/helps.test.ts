import { describe, expect, it } from 'vitest';
import type { ScoreId } from '../../../design/engineering';
import { starters } from '../../../design/presets';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { unitsFor } from '../../design/units';
import { scoreIds } from '../../device/phones';
import type { ReadoutId } from '../Readouts';
import { helpsFor, raises } from './helps';

const units = unitsFor('metric');
/** Every figure as a number that should go up. */
const better: Record<ReadoutId, (d: PhoneDesign) => number> = {
  hours: (d) => figuresOf(d).battery.hours,
  weight: (d) => -figuresOf(d).weight,
  thickness: (d) => -d.body.thickness,
  heat: (d) => -figuresOf(d).heat.skin,
  speed: (d) => figuresOf(d).heat.held,
  space: (d) => figuresOf(d).space.total - figuresOf(d).space.used,
  cost: (d) => -figuresOf(d).cost.total,
};
const stops = (d: PhoneDesign) =>
  figuresOf(d)
    .problems.filter((p) => p.level === 'stop')
    .map((p) => p.title);
const phones = starters.map((d) => [d.name, d] as const);

describe('helps', () => {
  it.each(phones)('helps %s with every figure, and breaks nothing', (_, d) => {
    for (const id of Object.keys(better) as ReadoutId[]) {
      const helps = helpsFor(id, d, units);
      expect(helps.length).toBeLessThanOrEqual(2);
      expect(new Set(helps.map((h) => h.kind)).size).toBe(helps.length);
      for (const { apply, what, gives, takes } of helps) {
        expect(better[id](apply(d)), `${id}: ${what}`).toBeGreaterThan(better[id](d));
        expect(stops(apply(d))).toEqual(stops(d));
        expect(`${what} ${gives}. ${takes}`).toMatch(/^[A-Z0-9].*\.$/);
      }
    }
  });
  it.each(phones)('raises the scores of %s', (_, d) => {
    for (const score of scoreIds)
      for (const { apply } of raises(score, d, units))
        expect(figuresOf(apply(d)).scores[score].value).toBeGreaterThan(
          figuresOf(d).scores[score].value,
        );
  });
  it('finds something for most phones and most scores', () => {
    const found = starters.flatMap((d) => scoreIds.map((s: ScoreId) => raises(s, d, units).length));
    expect(found.filter(Boolean).length / found.length).toBeGreaterThan(0.5);
  });
  it('has nothing to offer a phone that already holds all its speed', () => {
    const cool = starters.find((d) => figuresOf(d).heat.held === 1)!;
    expect(helpsFor('speed', cool, units)).toEqual([]);
  });
});
