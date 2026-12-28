import { describe, expect, it } from 'vitest';
import { isOut } from '../../design/days';
import { newPhone } from '../../design/defaults';
import { rivals, starters } from '../../design/presets';
import { isOnSale } from '../../design/shops';
import { LAST_YEAR, YEARS } from '../../design/years';
import { whenWas } from './dates';
import { edgePath } from './outlines';
import { allPhones, colourName, findPhones, shelvesFor } from './phones';
import { dimensions, leaders, lineUp, paletteOf, type SpecGroup, specSheet } from './spec';

const designs = [...starters, ...rivals.map((r) => r.design)];
const rival = (id: string) => rivals.find((r) => r.design.id === id)!.design;
const row = (sheet: SpecGroup[], id: string) =>
  sheet.flatMap((g) => g.rows).find((r) => r.id === id)!;

describe('the specification sheet', () => {
  it('says something for every line of every phone', () => {
    for (const d of designs)
      for (const { rows, headline } of specSheet(d)) {
        for (const r of rows) expect(`${r.label}: ${r.value}`).not.toMatch(/undefined|NaN|: $/);
        for (const h of headline) expect(`${h.value} ${h.label}`).not.toMatch(/undefined|NaN/);
      }
  });

  it('has the same lines in the same order for every phone, so they can be lined up', () => {
    const lines = (d: (typeof designs)[number]) =>
      specSheet(d).map((g) => [g.id, ...g.rows.map((r) => r.id)]);
    for (const d of designs) expect(lines(d)).toEqual(lines(designs[0]!));
  });

  it('uses the chosen units', () => {
    const d = rival('rival-spire');
    expect(dimensions(d, 'metric')).toBe('162 × 77 × 8.7\u00a0mm');
    expect(dimensions(d, 'imperial')).toBe('6.38 × 3.03 × 0.34\u00a0in');
    expect(row(specSheet(d, 'imperial'), 'weight').value).toMatch(/oz$/);
  });

  it('says what a phone does without', () => {
    const sheet = specSheet(rival('rival-barbican'));
    expect(row(sheet, 'zoom').absent).toBe(true);
    expect(row(sheet, 'wireless').absent).toBe(true);
    expect(row(sheet, 'headphone').absent).toBe(false);
  });

  it('opens a phone whose save has lost its lenses', () => {
    const base = newPhone();
    const d = { ...base, camera: { ...base.camera, lenses: [] } };
    expect(row(specSheet(d), 'main').value).toBe('0.3 MP basic');
  });
});

describe('colours', () => {
  it('names catalogue colours, and says what a mixed one is close to', () => {
    expect(colourName('#d8542f')).toBe('Rust');
    expect(colourName('#d04020')).toMatch(/^Close to /);
  });

  it('lists each colour once with the parts that wear it', () => {
    const base = newPhone();
    const palette = paletteOf(base);
    expect(new Set(palette.map((c) => c.hex)).size).toBe(palette.length);
    expect(palette.find((c) => c.name === 'Rust')?.parts).toBe('Frame, keys, lens rings');
  });
});

describe('lining up', () => {
  it('marks the better figure whichever way better is', () => {
    const table = lineUp([specSheet(rival('rival-spire')), specSheet(rival('rival-barbican'))]);
    const best = (id: string) =>
      table
        .flatMap((g) => g.rows)
        .find((r) => r.id === id)!
        .cells.map((c) => c.best);
    expect(best('hours')).toEqual([true, false]);
    expect(best('weight')).toEqual([false, true]);
    expect(best('edges')).toEqual([false, false]);
  });

  it('marks nothing when every figure is alike, and both of two that lead', () => {
    expect(leaders([5, 5], 'more')).toEqual([]);
    expect(leaders([5, 5, 3], 'more')).toEqual([0, 1]);
    expect(leaders([5, undefined], 'more')).toEqual([]);
  });
});

describe('finding phones', () => {
  const own = [
    newPhone({ id: 'a', name: 'Pip' }),
    newPhone({ id: 'b', name: 'Pip', year: 2013 }),
    newPhone({ id: 'c', name: '' }),
  ];
  it('drops repeats and phones that have been scrapped', () => {
    expect(findPhones(['a', 'gone', 'a', 'rival-spire'], own, null).map((p) => p.id)).toEqual([
      'a',
      'rival-spire',
    ]);
  });
  it('never shows two phones under one name', () => {
    const names = (...ids: string[]) => findPhones(ids, own, null).map((p) => p.name);
    expect(names('a', 'rival-pip')).toEqual(['Pip (2026)', 'Pip (2013)']);
    expect(names('b', 'rival-pip')).toEqual(['Pip (1)', 'Pip (2)']);
    expect(names('c', 'a')).toEqual(['Unnamed phone', 'Pip']);
  });
});

describe('the outline from the side', () => {
  it('is as thick and as tall as the phone, with the camera behind it', () => {
    for (const d of designs) {
      const path = edgePath(d);
      const [body, ...bumps] = path.split('Z').filter(Boolean);
      const points = [...body!.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1]!, +m[2]!]);
      const [xs, ys] = [points.map((p) => p[0]!), points.map((p) => p[1]!)];
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...xs)).toBeLessThanOrEqual(d.body.thickness);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(d.body.thickness - 0.2);
      expect(Math.min(...ys)).toBe(0);
      expect(Math.max(...ys)).toBe(d.body.height);
      expect(bumps.length > 0).toBe(d.camera.bump >= 0.05);
      for (const bump of bumps) {
        const [, x, from, to] = /^M(-?[\d.]+) ([\d.]+)H0V([\d.]+)H/.exec(bump)!.map(Number);
        expect(x).toBeCloseTo(-d.camera.bump);
        expect(from).toBeGreaterThanOrEqual(0);
        expect(to).toBeGreaterThan(from!);
        expect(to).toBeLessThanOrEqual(d.body.height);
      }
    }
  });
});

describe('dates', () => {
  const now = new Date(2026, 2, 12, 15, 0).getTime();
  it('are as exact as they need to be', () => {
    expect(whenWas(new Date(2026, 2, 12, 9, 5).getTime(), now)).toBe('Today at 09:05');
    expect(whenWas(new Date(2026, 2, 11, 23, 59).getTime(), now)).toBe('Yesterday at 23:59');
    expect(whenWas(new Date(2026, 2, 8, 12, 0).getTime(), now)).toBe('Sunday at 12:00');
    expect(whenWas(new Date(2025, 11, 1).getTime(), now)).toBe('1 December 2025');
  });
});

describe('the shelves of a year', () => {
  const everyone = allPhones([], null).rivals;
  it.each([2007, 2016, 2026])('put every rival on one of them, the nearest to %s first', (year) => {
    const { onSale, earlier, since } = shelvesFor({ year }, everyone, { year: LAST_YEAR });
    expect([...onSale, ...earlier, ...since]).toHaveLength(everyone.length);
    expect(onSale.every((p) => isOnSale(p.design, { year }))).toBe(true);
    const years = (list: typeof onSale) => list.map((p) => p.design.year);
    expect(years(earlier)).toEqual(years(earlier).toSorted((a, b) => b - a));
    expect(years(since)).toEqual(years(since).toSorted((a, b) => a - b));
  });
  it('say nothing of a phone that has not come out by today', () => {
    const today = { year: 2016, day: '10-01' };
    const { onSale, earlier, since } = shelvesFor({ year: 2013, day: '11-01' }, everyone, today);
    const seen = [...onSale, ...earlier, ...since].map((p) => p.design);
    expect(seen.length).toBeLessThan(everyone.length);
    for (const { year, day, name } of seen)
      expect(isOut({ year, on: day }, today), name).toBe(true);
    expect(since.map((p) => p.design.year)).toContain(2015);
  });
  it.each(YEARS)('hold phones of two makers or more that are on sale in %i', (year) => {
    const { onSale } = shelvesFor({ year }, everyone, { year });
    expect(new Set(onSale.map((p) => p.company!.name)).size).toBeGreaterThan(1);
  });
});
