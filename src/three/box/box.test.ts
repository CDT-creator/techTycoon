import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { catalog } from '../../design/catalog';
import { newPhone } from '../../design/defaults';
import type { BoxStyle, PhoneDesign } from '../../design/types';
import { makeItem } from './items/builders';
import { Parts } from './items/parts';
import { itemSize, laidOut, packed } from './layout';
import { cushion, heavy, settle, smooth, spring } from './motion';
import { boxSize } from './size';
import { LENGTH, openOf, type Pose, poseAt, STAGES, stillAt, unboxAt } from './timeline';
import { frame } from './view';

const styles: BoxStyle[] = ['lid', 'magnetic', 'sleeve', 'drawer', 'slim', 'tube'];
const everything = catalog.boxItems.map((i) => i.id);
const phone = (box: Partial<PhoneDesign['box']> = {}) => {
  const d = newPhone();
  return { ...d, box: { ...d.box, ...box } };
};

describe('box size', () => {
  it('holds the phone in every style, however tight', () => {
    for (const style of styles) {
      const s = boxSize(phone({ style, room: 0, contents: [] }));
      expect(s.w).toBeGreaterThan(s.phone.w);
      expect(s.h).toBeGreaterThan(s.phone.h);
      expect(s.d).toBeGreaterThan(s.phone.t + s.phone.bump);
    }
  });

  it('grows with the room slider and with what goes inside', () => {
    for (const style of styles) {
      const at = (room: number, contents: string[]) => boxSize(phone({ style, room, contents }));
      expect(at(1, []).w).toBeGreaterThan(at(0, []).w);
      expect(at(0, ['chargerFast']).d).toBeGreaterThanOrEqual(at(0, []).d);
    }
    const lid = (contents: string[]) => boxSize(phone({ contents })).d;
    expect(lid(['chargerFast'])).toBeGreaterThan(lid(['cable']));
  });
});

describe('contents', () => {
  const d = phone();
  const company = {
    founder: 'Ada',
    name: 'Harbour Light',
    logo: 'orbit',
    colour: '#2255aa',
  } as const;
  const family = {
    plastic: '#ffffff',
    trim: '#cccccc',
    accent: '#cc5533',
    dark: '#222222',
  } as const;

  it('has a model of the promised size for everything in the catalogue', () => {
    const piece = new Box3();
    let bounds = new Box3();
    // Measures the pieces as they are added, before any material is needed.
    class Ruler extends Parts {
      override add(...args: Parameters<Parts['add']>) {
        super.add(...args);
        args[1].computeBoundingBox();
        bounds.union(piece.copy(args[1].boundingBox!));
        return this;
      }
    }
    for (const id of everything) {
      bounds = new Box3();
      makeItem(id, d, company, family, new Ruler());
      const real = bounds.getSize(new Vector3());
      const want = itemSize(id, d);
      expect(Math.abs(real.x - want.w), `${id} width`).toBeLessThan(1.1);
      expect(Math.abs(real.y - want.h), `${id} height`).toBeLessThan(1.1);
      expect(real.z, `${id} depth`).toBeLessThan(want.t + 0.75);
      expect(bounds.min.z, `${id} rests on the table`).toBeGreaterThan(-0.06);
    }
  });

  it('packs everything inside the walls', () => {
    const { inner } = boxSize(d);
    const sizes = everything.map((id) => itemSize(id, d));
    packed(sizes, inner).forEach((spot, i) => {
      if (sizes[i]!.flat) return;
      expect(Math.abs(spot.x) + sizes[i]!.w / 2).toBeLessThanOrEqual(inner.w / 2 + 0.01);
      expect(Math.abs(spot.y)).toBeLessThan(inner.h);
    });
  });

  it('lays everything but thin paper out without overlaps', () => {
    const sizes = everything.map((id) => itemSize(id, d));
    const { spots, depth, width } = laidOut(sizes, 24);
    const solids = sizes.flatMap((s, i) =>
      s.t < 0.2 && s.flat ? [] : [{ ...s, ...spots[i]!, h: s.h }],
    );
    for (const a of solids)
      for (const b of solids) {
        if (a === b) continue;
        const apart =
          Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
        expect(apart).toBe(true);
      }
    for (const spot of spots) {
      expect(Math.abs(spot.x)).toBeLessThanOrEqual(width / 2);
      expect(spot.y).toBeLessThanOrEqual(0);
      expect(-spot.y).toBeLessThanOrEqual(depth);
    }
  });

  it('copes with an empty box and an unknown item', () => {
    expect(laidOut([], 24)).toMatchObject({ depth: 0, width: 0, spots: [] });
    expect(boxSize(phone({ contents: ['somethingOld'] })).d).toBeGreaterThan(0);
  });
});

describe('movement', () => {
  it('starts at rest and ends in place', () => {
    for (const ease of [cushion, heavy, settle, smooth, spring]) {
      expect(ease(0)).toBeCloseTo(0);
      expect(ease(1)).toBeCloseTo(1);
    }
    expect(cushion(0.3)).toBeLessThan(0.12);
  });

  it('is sealed when shut and laid out when open', () => {
    expect(poseAt(0)).toMatchObject({
      table: 0,
      seal: 0,
      open: 0,
      items: 0,
      rise: 0,
      awake: false,
    });
    expect(poseAt(1)).toMatchObject({ table: 1, seal: 1, open: 1, items: 1, awake: true });
  });

  it('runs the unboxing without jumps, in stage order', () => {
    expect(LENGTH).toBeGreaterThanOrEqual(9);
    expect(LENGTH).toBeLessThanOrEqual(12);
    expect(STAGES.map((s) => s.stage)).toEqual([
      'sealed',
      'opening',
      'reveal',
      'turn',
      'wake',
      'done',
    ]);
    STAGES.slice(1).forEach((s, i) => expect(s.at).toBeGreaterThan(STAGES[i]!.at));
    const keys = ['table', 'seal', 'open', 'lift', 'items', 'rise', 'turn'] as const;
    let before: Pose = unboxAt(0);
    for (let t = 0; t <= LENGTH; t += 1 / 60) {
      const now = unboxAt(t);
      for (const key of keys) expect(Math.abs(now[key] - before[key])).toBeLessThan(0.12);
      before = now;
    }
    expect(before.turn).toBeCloseTo(Math.PI * 2);
    expect(before.items).toBeCloseTo(1);
  });

  it('can be left half way without the box jumping', () => {
    for (let t = 0; t <= LENGTH; t += 0.1) {
      const left = unboxAt(t);
      const next = poseAt(openOf(left));
      expect(next.open).toBeCloseTo(left.open);
      expect(next.items).toBeCloseTo(left.items);
    }
  });

  it('shows stills in order when motion is turned down', () => {
    const seen = [0, 1.2, 2.3, 3.4, 4.5, 5.6, 60].map(stillAt);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen.at(-1)).toBe(LENGTH);
  });
});

describe('frame', () => {
  it('puts the middle of a space in the middle of the view', () => {
    const space = new Box3(new Vector3(-4, -8, -2), new Vector3(4, 8, 2));
    const view = frame(space, 0.4, 0.3);
    expect(view.x).toBeCloseTo(0);
    expect(view.y).toBeCloseTo(0);
    expect(frame(space.clone().expandByScalar(3), 0.4, 0.3).distance).toBeGreaterThan(
      view.distance,
    );
  });
});
