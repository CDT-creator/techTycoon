import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import type { Place } from './marks';
import { type Chips, isBehind, isSpot, light, type Lit, viewOfSpot } from './spotlight';

const at = (x: number, y: number, z = 0): Place => ({ x, y, z, w: 10, h: 12 });
const near = (...places: Place[]): Chips => ({ far: false, places });
function inside(memory: Chips): Lit {
  const material = new MeshStandardMaterial();
  const layers = Object.fromEntries(
    ['midframe', 'board', 'battery', 'lids', 'cooling'].map((name) => [
      name,
      new Mesh(new BoxGeometry(60, 40, 1), material),
    ]),
  );
  const chips = { chip: near(at(-10, 40)), memory, radio: near() };
  return { layers, material, chips, pivot: -3, away: -25 };
}

describe('a light on one part', () => {
  it('takes away what stands in front of it, and puts all back', () => {
    const [lit, marks] = [inside(near(at(5, 40), at(20, 40))), new Group()];
    light(lit, marks, 'memory', 35);
    expect(lit.layers.lids!.visible).toBe(false);
    expect(lit.layers.board!.material).toBe(lit.material);
    expect(lit.layers.cooling!.material).not.toBe(lit.material);
    expect(marks.children).toHaveLength(2);
    light(lit, marks, null, 35);
    const layers = Object.values(lit.layers);
    expect(layers.every((l) => l.visible && l.material === lit.material)).toBe(true);
    expect(marks.children).toHaveLength(0);
  });
  it('looks at the height of the chips it is about, and no higher than half the stage', () => {
    const low = viewOfSpot(inside(near(at(5, -60))), 'memory', 1);
    const both = viewOfSpot(inside(near(at(5, -60), at(-20, -40))), 'memory', 1);
    expect(low.y).toBeLessThan(both.y);
    const high = [40, 60].map((y) => viewOfSpot(inside(near(at(5, y))), 'memory', 1).y);
    expect(high[0]).toBe(high[1]);
  });
  it('turns the board over for chips on the side facing the screen', () => {
    const lit = inside({ far: true, places: [at(20, 40)] });
    expect(isBehind(lit, 'memory')).toBe(true);
    expect(isBehind(lit, 'chip')).toBe(false);
    expect(isBehind(lit, 'cooling')).toBe(false);
  });
  it('knows its parts from the other views', () => {
    expect(['chip', 'radio', 'inside', 'back'].map(isSpot)).toEqual([true, true, false, false]);
  });
});
