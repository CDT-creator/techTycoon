import { describe, expect, it } from 'vitest';
import { type Anchor, isBehind, placeLabels } from './pinPlaces';

const area = { left: 0, top: 0, right: 340, bottom: 320, leftTop: 0 };
const label = (id: string, x: number, y: number): Anchor => ({ id, x, y, height: 30 });

/** Whether two labels share any place. */
const clash = (places: ReturnType<typeof placeLabels>) => {
  const all = [...places.values()];
  return all.some((a, i) =>
    all.slice(i + 1).some((b) => a.side === b.side && Math.abs(a.top - b.top) < 30),
  );
};

describe('labels beside a product', () => {
  it('stand on the side of their part, level with it', () => {
    const places = placeLabels([label('a', 120, 100), label('b', 220, 200)], area);
    expect(places.get('a')).toEqual({ side: 'left', top: 85 });
    expect(places.get('b')).toEqual({ side: 'right', top: 185 });
  });

  it('never lie on each other or outside, however close their parts are', () => {
    const many = Array.from({ length: 9 }, (_, i) => label(`p${i}`, 150 + i * 3, 300 + i));
    const placed = placeLabels(many, area);
    expect(placed.size).toBe(9);
    expect(clash(placed)).toBe(false);
    for (const { top } of placed.values()) {
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + 30).toBeLessThanOrEqual(320);
    }
  });

  it('share the two sides when all parts lie on one', () => {
    const placed = placeLabels(
      ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => label(id, 100, i * 40)),
      area,
    );
    const left = [...placed.values()].filter((p) => p.side === 'left').length;
    expect([left, 6 - left]).toEqual([4, 2]);
  });
});

describe('a part on the far side', () => {
  const onTheEdge = { x: 3, z: 0 };
  /** How often it changes between the sides while the phone turns through these angles. */
  const changes = (yaws: number[], part = onTheEdge) => {
    let [was, count] = [isBehind(part, yaws[0]!, false), 0];
    for (const yaw of yaws) {
      const is = isBehind(part, yaw, was);
      if (is !== was) count++;
      was = is;
    }
    return count;
  };

  it('is one on the back, seen from the front', () => {
    expect(isBehind({ x: 1, z: -0.4 }, 0, false)).toBe(true);
    expect(isBehind({ x: 1, z: 0.4 }, 0, true)).toBe(false);
    expect(isBehind({ x: 1, z: -0.4 }, Math.PI, true)).toBe(false);
  });
  it('changes once as the phone turns, and never while it trembles', () => {
    const round = Array.from({ length: 200 }, (_, i) => 0.8 - i * 0.008);
    expect(changes(round)).toBe(1);
    const trembling = Array.from({ length: 200 }, (_, i) => (i % 2 ? 0.02 : -0.02));
    expect(changes(trembling)).toBe(0);
  });
});
