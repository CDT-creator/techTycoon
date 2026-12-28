import { describe, expect, it } from 'vitest';
import { catalog, pick } from '../../../design/catalog';
import { newPhone } from '../../../design/defaults';
import { figures, measure } from '../../../design/engineering';
import { cameraLayout } from '../../../design/layout';
import type { CameraArrangement, CameraHousing, PhoneDesign } from '../../../design/types';
import { YEARS } from '../../../design/years';
import { patch } from '../../design/panel';
import {
  asSeenBy,
  bestOfKind,
  lensRoom,
  marksOf,
  mayHavePair,
  missingKind,
  moved,
  nextLens,
  rivalLens,
  tooDeep,
  waysToHold,
  waysToLay,
  withLenses,
} from './opticsRules';

const phone = newPhone();
const lens = (id: string) => pick(catalog.lenses, id);
const titles = (d: PhoneDesign) => figures(d).problems.map((p) => p.title);

describe('the row of lenses', () => {
  it('moves one and keeps the others in order', () => {
    expect(moved(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });
  it('agrees with engineering about which lenses are too deep', () => {
    const room = lensRoom(measure(phone));
    for (const l of catalog.lenses) {
      const fitted = patch('camera', { lenses: [l.id, 'ultra12'] })(phone);
      expect(titles(fitted).includes('The camera is too deep'), l.name).toBe(tooDeep(l, room) > 0);
    }
  });
});

describe('a lens more', () => {
  it('is of the kind the phone has least of', () => {
    const of = (...types: ('wide' | 'ultrawide' | 'periscope' | 'macro')[]) =>
      missingKind(types.map((type) => ({ type })));
    expect(of('ultrawide')).toBe('wide');
    expect(of('wide')).toBe('ultrawide');
    expect(of('wide', 'ultrawide')).toBe('tele');
    expect(of('wide', 'ultrawide', 'periscope')).toBe('macro');
  });
  it('is on sale and fits, in every year there can be one', () => {
    const one = patch('camera', { lenses: ['wide2'] })(phone);
    const paired = YEARS.filter((year) => mayHavePair({ ...one, year }));
    expect(paired[0]).toBeGreaterThan(YEARS[0]!);
    expect(paired.at(-1)).toBe(YEARS.at(-1));
    for (const year of paired) {
      const next = nextLens([lens('wide2')], 6, { year });
      expect(next.year, `${year}`).toBeLessThanOrEqual(year);
      expect(next.depth, `${year}`).toBeLessThanOrEqual(6);
    }
    expect(nextLens([lens('wide50')], 8, { year: 2022 }).type).toBe('ultrawide');
  });
  it('makes a layout for one lens give way', () => {
    const one = patch('camera', { lenses: ['wide50'], arrangement: 'single' })(phone);
    const two = withLenses(one, ['wide50', 'ultra12']);
    expect(two.camera.arrangement).not.toBe('single');
    expect(titles(two)).not.toContain('Only one lens has a place');
    const own = patch('camera', { arrangement: 'ring' })(one);
    expect(withLenses(own, ['wide50', 'ultra12']).camera.arrangement).toBe('ring');
    expect(withLenses(two, ['wide50']).camera.arrangement).toBe('single');
  });
});

describe('the ways to lay lenses out', () => {
  const lenses = ['wide50', 'ultra12', 'tele10', 'macro5', 'depth'];
  const camera = (n: number, arrangement: string, housing: CameraHousing = 'circle') =>
    patch('camera', {
      lenses: lenses.slice(0, n),
      arrangement: arrangement as CameraArrangement,
      housing,
    })(phone);
  /** Where the lenses stand among each other, the main one first. */
  const places = (n: number, way: string) => {
    const [main, ...rest] = cameraLayout(camera(n, way)).lenses;
    return rest.map((l) => [l.x - main!.x, l.y - main!.y] as const);
  };
  const apart = (n: number, a: string, b: string) => {
    const other = places(n, b);
    return Math.max(
      ...places(n, a).map(([x, y], i) => Math.hypot(x - other[i]![0], y - other[i]![1])),
    );
  };
  const listed = (d: PhoneDesign) => waysToLay(d.camera).map((o) => o.id);

  it('are few with two lenses, and what is left out would look like one of them', () => {
    const ways = listed(camera(2, 'row'));
    expect(ways).toEqual(['row', 'column', 'diagonal']);
    for (const a of ways)
      for (const b of ways) if (a !== b) expect(apart(2, a, b), `${a}, ${b}`).toBeGreaterThan(8);
    for (const left of ['square', 'triangle', 'ring', 'bar', 'scattered'])
      expect(Math.min(...ways.map((w) => apart(2, w, left))), left).toBeLessThan(3);
  });
  it('are all there with three, and one in use is never hidden', () => {
    expect(listed(camera(3, 'row'))).toHaveLength(8);
    expect(listed(camera(2, 'ring'))).toContain('ring');
    expect(listed(camera(3, 'single'))).toContain('single');
  });
  it('leave out the pill where it would be a circle', () => {
    const holds = (way: string, housing?: CameraHousing) =>
      waysToHold(camera(3, way, housing).camera).some((o) => o.id === 'pill');
    for (const way of listed(camera(3, 'single'))) {
      const { width, height } = cameraLayout(camera(3, way, 'pill')).bounds;
      const slim = Math.min(width, height) / Math.max(width, height) < 0.75;
      if (slim) expect(holds(way), way).toBe(true);
    }
    expect(holds('ring')).toBe(false);
    expect(holds('ring', 'pill')).toBe(true);
  });
});

describe('a comparison', () => {
  it('holds a lens up against others of its kind', () => {
    const usual = rivalLens(lens('wide50'), 'usual', { year: 2024 })!;
    const best = rivalLens(lens('wide50'), 'best', { year: 2024 })!;
    const past = rivalLens(lens('wide50'), 'past', { year: 2024 })!;
    expect(best.id).toBe('wide50iris');
    expect(usual.quality).toBeLessThan(best.quality);
    expect(past.quality).toBeLessThan(best.quality);
    expect(rivalLens(lens('peri10'), 'past', { year: 2021 })).toBeNull();
  });
  it('looks at the same thing, cutting out the middle when it has to', () => {
    expect(asSeenBy(lens('wide50'), lens('tele10'))).toMatchObject({ zoom: 1, crop: 3 });
    expect(asSeenBy(lens('peri10'), lens('peri12'))).toMatchObject({ zoom: 5, crop: 1 });
  });
});

describe('the marks', () => {
  const marks = (id: string, year: number) => {
    const { quality, type } = lens(id);
    return marksOf(quality, bestOfKind(type, { year }));
  };
  it('give ten to the best of the year and nobody more', () => {
    expect(marks('wide5', 2007)).toEqual({ day: 1, night: 1 });
    expect(marksOf(12, 10)).toEqual({ day: 1, night: 1 });
  });
  it('fall as the years go by, and faster in the dark', () => {
    const [then, now] = [marks('wide5', 2007), marks('wide5', 2010)];
    expect(now.day).toBeLessThan(then.day);
    expect(now.night).toBeLessThan(now.day);
  });
  it('judge both kinds of zoom together', () => {
    expect(bestOfKind('tele', { year: 2024 })).toBe(bestOfKind('periscope', { year: 2024 }));
  });
});
