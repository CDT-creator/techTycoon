import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { outline, slab } from './solid';

describe('solid', () => {
  it('keeps the outline inside its box with outward normals', () => {
    for (const p of outline(70, 150, 10)) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(35.0001);
      expect(Math.abs(p.y)).toBeLessThanOrEqual(75.0001);
      expect(p.x * p.nx + p.y * p.ny).toBeGreaterThan(0);
      expect(Math.hypot(p.nx, p.ny)).toBeCloseTo(1);
    }
  });

  it('winds every face outwards', () => {
    const g = slab(70, 150, 8, 10, 2);
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const idx = g.getIndex()!;
    const v = (i: number) => new Vector3().fromBufferAttribute(pos, idx.getX(i));
    let checked = 0;
    for (let i = 0; i < idx.count; i += 3) {
      const [a, b, c] = [v(i), v(i + 1), v(i + 2)];
      const face = b.clone().sub(a).cross(c.clone().sub(a));
      if (face.length() < 1e-6) continue;
      const n = new Vector3().fromBufferAttribute(nor, idx.getX(i));
      expect(face.normalize().dot(n)).toBeGreaterThan(0.2);
      checked++;
    }
    expect(checked).toBeGreaterThan(500);
  });
});
