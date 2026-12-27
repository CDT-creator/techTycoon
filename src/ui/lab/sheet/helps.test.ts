import { describe, expect, it } from 'vitest';
import type { ScoreId } from '../../../design/engineering';
import { starters } from '../../../design/presets';
import { template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { unitsFor } from '../../design/units';
import { scoreIds } from '../../device/phones';
import type { ReadoutId } from '../Readouts';
import { helpsFor, raises } from './helps';
import { moveKinds, movesOf } from './moves';
import { fitFor } from './people';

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
const ids = Object.keys(better) as ReadoutId[];
/** The smallest step of each that a page writes down. */
const least: Record<ReadoutId, number> = {
  hours: 0.1,
  weight: 1,
  thickness: 0.1,
  heat: 0.5,
  speed: 0.01,
  space: 0.1,
  cost: 0.1,
};
const stops = (d: PhoneDesign) =>
  figuresOf(d)
    .problems.filter((p) => p.level === 'stop')
    .map((p) => p.title);
const phones = starters.map((d) => [d.name, d] as const);

describe('helps', () => {
  it.each(phones)('helps %s with every figure, and breaks nothing', (_, d) => {
    for (const id of ids) {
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
  const ordinary = [2007, 2014, 2023].flatMap((year) => [
    template(year, 'entry'),
    template(year, 'middle'),
  ]);
  it.each(ordinary.map((d) => [d.id, d] as const))(
    'never says that nothing helps the %s while something would for nothing',
    (_, d) => {
      const grumbles = (d: PhoneDesign) =>
        figuresOf(d).problems.filter((p) => p.level !== 'tip').length;
      const helpless = ids.filter((id) => !helpsFor(id, d, units).length);
      const changed = movesOf(d, moveKinds, units).map((move) => ({
        ...move,
        next: move.apply(d),
      }));
      const free = changed.filter(
        ({ next }) =>
          figuresOf(next).cost.total <= figuresOf(d).cost.total &&
          fitFor(next, d.aim).exact >= fitFor(d, d.aim).exact &&
          grumbles(next) <= grumbles(d),
      );
      for (const id of helpless)
        for (const { what, next } of free)
          expect(better[id](next), `${id}: ${what}`).toBeLessThan(better[id](d) + least[id]);
    },
  );
  it('counts the last bit of speed, and what it costs', () => {
    const [cooler] = helpsFor('speed', template(2014, 'middle'), units);
    expect(figuresOf(template(2014, 'middle')).heat.held).toBeGreaterThan(0.97);
    expect(cooler).toMatchObject({ what: 'A heat pipe instead of the graphite sheet' });
    expect(cooler!.gives).toBe('would hold 100% of its speed');
    expect(cooler!.takes).toMatch(/^It costs \$1\.\d\d more, /);
  });
  it('has nothing to offer a phone that already holds all its speed', () => {
    const cool = starters.find((d) => figuresOf(d).heat.held === 1)!;
    expect(helpsFor('speed', cool, units)).toEqual([]);
  });
});
