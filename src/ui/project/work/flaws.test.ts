import { describe, expect, it } from 'vitest';
import { bugRows } from '../../../business/bugs';
import { factoryRisk, isFault } from '../../../business/work/faults';
import { starters } from '../../../design/presets';
import type { StationId } from '../../../design/stations';
import { template } from '../../../design/templates';
import type { PhoneDesign } from '../../../design/types';
import { YEARS } from '../../../design/years';
import { placeOf } from '../../../three/phone/places';
import { bodyShape } from '../../../three/phone/shape';
import { flawOf, hasPicture } from '../../../three/phone/flaws';

const phones: PhoneDesign[] = [
  ...YEARS.flatMap((y) => (['entry', 'middle', 'top'] as const).map((k) => template(y, k))),
  ...starters,
];

describe('faults of the factory', () => {
  it('can be seen on every phone that may have them, all but the two that hide inside', () => {
    const unseen = new Set<string>();
    for (const design of phones) {
      const shape = bodyShape(design);
      for (const { id } of factoryRisk(design).risks) {
        // The logo is only there once the company has one.
        if (id === 'rubs') continue;
        const flaw = flawOf(id, { design, shape, eye: -1 });
        if (!flaw) {
          unseen.add(id);
          continue;
        }
        const { yaw, pitch, distance, x, y } = flaw.view;
        for (const n of [yaw, pitch, distance, x, y, ...flaw.at]) expect(n).toBeTypeOf('number');
        expect([yaw, pitch, distance, x, y, ...flaw.at].every(Number.isFinite), id).toBe(true);
        // From close by, but not from inside the phone.
        expect(distance, id).toBeGreaterThan(shape.half / 10);
        expect(Math.abs(flaw.at.x), id).toBeLessThanOrEqual(shape.width / 2 + 0.1);
        expect(Math.abs(flaw.at.y), id).toBeLessThanOrEqual(shape.height / 2);
      }
    }
    expect([...unseen].filter((id) => hasPicture(id))).toEqual([]);
    expect([...unseen].every((id) => ['bend', 'tick'].includes(id))).toBe(true);
  });

  it('are named as the business names them', () => {
    const known = ['seam', 'lift', 'line', 'leak', 'reader', 'key', 'ball', 'bulge', 'chip'];
    const others = ['shrink', 'shades', 'scratch', 'crooked', 'rail', 'creak', 'rubs'];
    for (const id of [...known, ...others])
      expect([id, isFault(id), hasPicture(id)]).toEqual([id, true, true]);
  });
});

describe('the place of a part', () => {
  it('lies on the phone or in it, for every bug on every phone', () => {
    const pages = [...new Set(bugRows.map(([, place]) => place))];
    for (const design of phones) {
      const shape = bodyShape(design);
      for (const page of pages) {
        const [bench, at] = page.split('/') as [StationId, string];
        const { x, y, z } = placeOf(bench, at, design, shape);
        const where = `${page} on ${design.year} ${design.name}`;
        expect(Math.abs(x), where).toBeLessThanOrEqual(shape.width / 2 + 0.01);
        expect(Math.abs(y), where).toBeLessThanOrEqual(shape.height / 2 + 0.01);
        expect(Math.abs(z), where).toBeLessThanOrEqual(shape.half + 0.01);
      }
    }
  });
});
