import { BufferGeometry, Float32BufferAttribute } from 'three';
import { outline } from '../solid';

export interface Vertex {
  p: [number, number, number];
  n: [number, number, number];
  /** Place on the printed sheet, 0 to 1. */
  uv?: [number, number];
  /** Place on the paper itself, so the grain has one scale everywhere. Stored in millimetres. */
  cm?: [number, number];
  /** 0 to 1: how much light reaches this corner. */
  light?: number;
}

/**
 * Collects rows of points into a geometry. Two sets of UVs let a printed sheet
 * and the paper grain lie on the same surface at different scales.
 */
export class Mesher {
  private p: number[] = [];
  private n: number[] = [];
  private uv: number[] = [];
  private mm: number[] = [];
  private light: number[] = [];
  private index: number[] = [];
  private groups: { start: number; material: number }[] = [];

  /** Triangles added from here on use this material. */
  use(material: number) {
    this.groups.push({ start: this.index.length, material });
  }

  row(points: Vertex[]): number[] {
    return points.map(({ p, n, uv = [0, 0], cm = [p[0], p[1]], light = 1 }) => {
      this.p.push(...p);
      this.n.push(...n);
      this.uv.push(...uv);
      this.mm.push(cm[0] * 10, cm[1] * 10);
      this.light.push(light, light, light);
      return this.p.length / 3 - 1;
    });
  }

  /** Joins two rows. Front faces are seen with `a` below `b` when the rows run to the right. */
  join(a: number[], b: number[], flip = false) {
    for (let i = 0; i < a.length - 1; i++) {
      const [q, r, s, t] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
      if (flip) this.index.push(q, s, r, q, t, s);
      else this.index.push(q, r, s, q, s, t);
    }
  }

  strips(rows: Vertex[][], flip = false) {
    const ids = rows.map((r) => this.row(r));
    for (let i = 0; i < ids.length - 1; i++) this.join(ids[i]!, ids[i + 1]!, flip);
  }

  /** Fills a ring from its middle. */
  fan(ring: Vertex[], centre: Vertex, flip = false) {
    const [c] = this.row([centre]);
    const ids = this.row(ring);
    for (let i = 0; i < ids.length; i++) {
      const j = (i + 1) % ids.length;
      if (flip) this.index.push(c!, ids[j]!, ids[i]!);
      else this.index.push(c!, ids[i]!, ids[j]!);
    }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setAttribute('uv1', new Float32BufferAttribute(this.mm, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.light, 3));
    g.setIndex(this.index);
    this.groups.forEach(({ start, material }, i) => {
      const end = this.groups[i + 1]?.start ?? this.index.length;
      if (end > start) g.addGroup(start, end - start, material);
    });
    return g;
  }
}

export interface EdgePoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
  /** Distance along this side, 0 to 1 and in centimetres. */
  along: number;
  cm: number;
}

const STEPS = 4;

/** A rounded rectangle cut into its right, top, left and bottom sides, each from mid-corner to mid-corner. */
export function sidesOf(w: number, h: number, radius: number): EdgePoint[][] {
  const ring = outline(w, h, Math.max(radius, 0.005), 2, STEPS);
  const corner = (i: number) =>
    ring.slice((i % 4) * (STEPS + 1), (i % 4) * (STEPS + 1) + STEPS + 1);
  return [3, 0, 1, 2].map((from) => {
    const points = [...corner(from).slice(STEPS / 2), ...corner(from + 1).slice(0, STEPS / 2 + 1)];
    let length = 0;
    const far = points.map((p, i) => {
      const before = points[i - 1];
      if (before) length += Math.hypot(p.x - before.x, p.y - before.y);
      return length;
    });
    return points.map((p, i) => ({ ...p, along: far[i]! / length, cm: far[i]! }));
  });
}
