import { describe, expect, it } from 'vitest';
import { type Anchor, placeLabels } from './pinPlaces';

const area = { left: 0, top: 0, right: 340, bottom: 320 };
const label = (id: string, x: number, y: number): Anchor => ({ id, x, y, width: 100, height: 30 });

/** Whether two labels share any place. */
const clash = (placed: ReturnType<typeof placeLabels>) =>
  placed.some((a) =>
    placed.some((b) => a.id < b.id && a.side === b.side && Math.abs(a.top - b.top) < 30),
  );

describe('labels beside a product', () => {
  it('stand on the side of their part, level with it', () => {
    const [left, right] = placeLabels([label('a', 120, 100), label('b', 220, 200)], area);
    expect(left).toEqual({ id: 'a', side: 'left', left: 0, top: 85 });
    expect(right).toEqual({ id: 'b', side: 'right', left: 240, top: 185 });
  });

  it('never lie on each other or outside, however close their parts are', () => {
    const many = Array.from({ length: 9 }, (_, i) => label(`p${i}`, 150 + i * 3, 300 + i));
    const placed = placeLabels(many, area);
    expect(placed).toHaveLength(9);
    expect(clash(placed)).toBe(false);
    for (const { top } of placed) {
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + 30).toBeLessThanOrEqual(320);
    }
  });

  it('share the two sides when all parts lie on one', () => {
    const placed = placeLabels(
      ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => label(id, 100, i * 40)),
      area,
    );
    const left = placed.filter((p) => p.side === 'left').length;
    expect([left, 6 - left]).toEqual([4, 2]);
  });
});
