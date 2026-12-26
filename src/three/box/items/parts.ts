import {
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Group,
  type Material,
  Matrix4,
  Mesh,
  TubeGeometry,
  Vector3,
  Euler,
  Quaternion,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Hex } from '../../../design/types';
import type { Area } from '../artwork';
import { paperUv } from '../paperUv';
import { panel } from '../shell';

/** Materials shared by everything in the box. Colour comes from the vertices. */
export type Stuff = 'plastic' | 'metal' | 'paper' | 'cloth' | 'leather' | 'clear';

export interface At {
  x?: number;
  y?: number;
  z?: number;
  /** Turns in radians, applied in the order x, y, z. */
  rx?: number;
  ry?: number;
  rz?: number;
}

/** Side of the printed sheet that every paper item is cut from, in centimetres. */
export const SHEET = 25.6;
const WHITE: Area = { x: 24.9, y: 24.9, w: 0.4, h: 0.4 };

/**
 * Gathers the pieces of one item and joins those made of the same stuff, so even
 * a detailed item costs only a few draw calls.
 */
export class Parts {
  private piles = new Map<Stuff, BufferGeometry[]>();

  /** Takes over the geometry. */
  add(stuff: Stuff, g: BufferGeometry, colour: Hex, at: At = {}): this {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0 } = at;
    g.applyMatrix4(
      new Matrix4().compose(
        new Vector3(x, y, z),
        new Quaternion().setFromEuler(new Euler(rx, ry, rz)),
        new Vector3(1, 1, 1),
      ),
    );
    const printed = g.userData.printed as boolean | undefined;
    const count = g.getAttribute('position').count;
    if (!printed) {
      const middle = [(WHITE.x + 0.2) / SHEET, 1 - (WHITE.y + 0.2) / SHEET];
      const uv = Float32Array.from({ length: count * 2 }, (_, i) => middle[i % 2]!);
      g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    }
    paperUv(g);
    const { r, g: green, b } = new Color(colour);
    const tint = Float32Array.from({ length: count * 3 }, (_, i) => [r, green, b][i % 3]!);
    g.setAttribute('color', new Float32BufferAttribute(tint, 3));
    if (!g.getIndex()) g.setIndex(Array.from({ length: count }, (_, i) => i));
    g.clearGroups();
    const pile = this.piles.get(stuff) ?? [];
    this.piles.set(stuff, [...pile, g]);
    return this;
  }

  /** A sheet of paper whose front shows part of the printed sheet. */
  print(w: number, h: number, thick: number, area: Area, at: At = {}, radius = 0.1): this {
    const g = panel(w, h, thick, radius);
    const uv = g.getAttribute('uv');
    const facing = g.getAttribute('normal');
    for (let i = 0; i < uv.count; i++) {
      const front = facing.getZ(i) > 0.3;
      const [u, v] = [uv.getX(i), uv.getY(i)];
      const x = front ? area.x + u * area.w : WHITE.x + 0.2;
      const y = front ? area.y + (1 - v) * area.h : WHITE.y + 0.2;
      uv.setXY(i, x / SHEET, 1 - y / SHEET);
    }
    g.userData.printed = true;
    return this.add('paper', g, '#ffffff', { ...at, z: (at.z ?? 0) + thick });
  }

  build(materials: Record<Stuff, Material>): Group {
    const group = new Group();
    for (const [stuff, pile] of this.piles) {
      const merged = mergeGeometries(pile);
      pile.forEach((g) => g.dispose());
      group.add(new Mesh(merged, materials[stuff]));
    }
    return group;
  }
}

/** A round wire through points. */
export function wire(points: Vector3[], radius: number, steps = points.length * 3, sides = 7) {
  return new TubeGeometry(new CatmullRomCurve3(points), steps, radius, sides);
}

/** Points of a coil lying on the table, with both ends led out of it. */
export function coil(
  turns: number,
  inner: number,
  outer: number,
  thick: number,
  ends: Vector3[][],
) {
  const [first = [], last = []] = ends;
  const steps = Math.round(turns * 22);
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const a = t * turns * Math.PI * 2 - Math.PI / 2;
    // Loops lean on each other instead of lying in a perfect spiral.
    const r = inner + (outer - inner) * (0.5 - 0.5 * Math.cos(t * Math.PI * turns * 1.7));
    const lift = thick * (1 + 0.9 * (0.5 + 0.5 * Math.sin(t * 17)) + t * 0.8);
    return new Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.96, lift);
  });
  return [...first, ...points, ...last];
}
