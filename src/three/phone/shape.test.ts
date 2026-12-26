import { type BufferGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { newPhone } from '../../design/defaults';
import type { FrameProfile, PhoneDesign } from '../../design/types';
import { outline, type ProfilePoint, solid } from '../solid';
import { bodyShape, insetAt } from './shape';

const profiles: FrameProfile[] = ['flat', 'round', 'chamfer', 'waterfall', 'bevel'];

function* designs(): Generator<PhoneDesign> {
  const base = newPhone();
  for (const profile of profiles)
    for (const thickness of [5.5, 8, 14])
      for (const radius of [0, 2, 9, 20, 36])
        for (const backCurve of [0, 0.5, 1])
          for (const curve of [0, 0.5, 1])
            yield {
              ...base,
              body: { ...base.body, profile, thickness, radius, backCurve },
              display: { ...base.display, curve },
            };
}
const name = (d: PhoneDesign) =>
  `${d.body.profile} ${d.body.thickness} mm, radius ${d.body.radius}, back ${d.body.backCurve}, front ${d.display.curve}`;
const each = (check: (d: PhoneDesign, label: string) => void) => {
  for (const d of designs()) check(d, name(d));
};

describe('bodyShape', () => {
  it('runs from back to front without doubling back', () => {
    each((d, label) => {
      const s = bodyShape(d);
      const side = s.frame.slice(1, -1);
      for (const list of [side, s.glass, s.back.slice(0, -1)])
        list.forEach((p, i) => {
          expect(Number.isFinite(p.inset) && Number.isFinite(p.z), label).toBe(true);
          if (i) expect(p.z, label).toBeGreaterThanOrEqual(list[i - 1]!.z - 1e-9);
        });
      expect(side[0]!.z, label).toBeGreaterThanOrEqual(-s.half - 1e-9);
      expect(side.at(-1)!.z, label).toBeLessThanOrEqual(s.half + 1e-9);
    });
  });

  it('leaves a side wall to put keys on', () => {
    each((d, label) => {
      const { from, to } = bodyShape(d).wall;
      expect(to - from, label).toBeGreaterThan(d.body.thickness * 0.12);
    });
  });

  it('closes the seams between the frame, the back and the glass', () => {
    each((d, label) => {
      const s = bodyShape(d);
      const gap = (a: ProfilePoint, b: ProfilePoint) => Math.hypot(a.inset - b.inset, a.z - b.z);
      expect(gap(s.frame[1]!, s.back.at(-2)!), label).toBeLessThan(0.15);
      expect(gap(s.frame.at(-2)!, s.glass[1]!), label).toBeLessThan(0.15);
    });
  });

  it('puts things on the surface', () => {
    each((d, label) => {
      const s = bodyShape(d);
      for (const p of s.glass.slice(1)) expect(s.frontZ(p.inset), label).toBeCloseTo(p.z, 2);
      for (const p of s.back.slice(0, -1)) expect(s.backZ(p.inset), label).toBeCloseTo(p.z, 2);
    });
  });

  it('makes faces that look outwards', () => {
    each((d, label) => {
      const s = bodyShape(d);
      const size = { width: s.width, height: s.height, radius: s.radius };
      expect(turned(solid({ ...size, profile: s.frame })), label).toBe(0);
      expect(turned(solid({ ...size, profile: s.glass, capFront: true })), label).toBe(0);
      expect(turned(solid({ ...size, profile: s.back, capBack: true })), label).toBe(0);
    });
  }, 20_000);
});

/** How many triangles face the other way from their own shading. */
function turned(g: BufferGeometry): number {
  const at = g.getAttribute('position');
  const facing = g.getAttribute('normal');
  const index = g.getIndex()!;
  const [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let count = 0;
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(at, index.getX(i));
    b.fromBufferAttribute(at, index.getX(i + 1)).sub(a);
    c.fromBufferAttribute(at, index.getX(i + 2)).sub(a);
    const face = b.cross(c);
    // Triangles squashed to nothing in a square corner are never seen.
    if (face.length() < 1e-5) continue;
    if (face.dot(n.fromBufferAttribute(facing, index.getX(i))) < 0) count++;
  }
  return count;
}

describe('insetAt', () => {
  it('agrees with the outline the body is made from', () => {
    for (const inset of [0, 1, 4])
      for (const p of outline(70 - 2 * inset, 150 - 2 * inset, 12 - inset))
        expect(insetAt(p.x, p.y, 70, 150, 12)).toBeCloseTo(inset, 5);
  });
});
