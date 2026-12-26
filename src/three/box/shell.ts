import type { BufferGeometry } from 'three';
import { type EdgePoint, Mesher, sidesOf, type Vertex } from './mesher';

/** Material slots, in the order styles pass them to `mesh`. */
const FACE = 0;
const SIDE = 1;
const INNER = 2;
const CEILING = 3;
const EDGE = 4;

export interface ShellShape {
  w: number;
  h: number;
  depth: number;
  board: number;
  /** Rounding of the four upright corners, and of the edge round the face. */
  radius?: number;
  bevel?: number;
  /**
   * Made to be a base: turned over about X, so prints on its outside are turned
   * too and still read the right way up.
   */
  base?: boolean;
}

const ROUND = 3;

/**
 * A lid: closed face at the top (z = 0, facing +Z), walls hanging down to
 * z = -depth. The four sides share one printed sheet, a row each, in the order
 * right, top, left, bottom.
 *
 * Slots: face, sides, inside walls, inside of the face, rim.
 */
export function shell(o: ShellShape): BufferGeometry {
  const { w, h, depth, board, radius = 0.12, bevel = 0.07, base = false } = o;
  const m = new Mesher();
  const sides = sidesOf(w, h, radius);

  m.use(SIDE);
  sides.forEach((side, i) => {
    const row = base ? (4 - i) % 4 : i;
    m.strips([wall(side, row, -depth, 0, base), wall(side, row, -bevel, 1, base)]);
  });
  m.use(FACE);
  face(m, w, h, radius, bevel, base);

  const inside = sidesOf(w - board * 2, h - board * 2, Math.max(radius - board, 0.03));
  m.use(EDGE);
  sides.forEach((side, s) =>
    m.strips([level(side, -depth, -1), level(inside[s]!, -depth, -1)], true),
  );
  m.use(INNER);
  const low = -board;
  const mid = low - Math.min(1.4, (depth - board) * 0.5);
  inside.forEach((side) =>
    m.strips(
      [
        [-depth, 1],
        [mid, 0.86],
        [low, 0.5],
      ].map(([z, light]) => inward(side, z!, light!)),
      true,
    ),
  );
  m.use(CEILING);
  ceiling(m, w - board * 2, h - board * 2, low, 0.52);
  return m.build();
}

/** A stiff board with rounded edges, its front at z = 0. Slots: front, edge, back. */
export function panel(w: number, h: number, thick: number, radius = 0.12): BufferGeometry {
  const m = new Mesher();
  const bevel = Math.min(0.06, thick * 0.4);
  m.use(0);
  face(m, w, h, radius, bevel, false);
  m.use(1);
  sidesOf(w, h, radius).forEach((side) =>
    m.strips([wall(side, 0, -thick + bevel, 0, false), wall(side, 0, -bevel, 1, false)]),
  );
  const ring = (inset: number, z: number, out: number): Vertex[] =>
    sidesOf(w - inset * 2, h - inset * 2, Math.max(radius - inset, 0.02)).flatMap((side) =>
      side.slice(0, -1).map(({ x, y, nx, ny }) => ({
        ...under(x, y, w, h, z),
        n: [nx * out, ny * out, -Math.sqrt(1 - out * out)] as Vertex['n'],
      })),
    );
  m.use(2);
  const rings = [ring(0, -thick + bevel, 1), ring(bevel, -thick, 0)];
  m.strips(
    rings.map((r) => [...r, r[0]!]),
    true,
  );
  m.fan(rings[1]!, under(0, 0, w, h, -thick), true);
  return m.build();
}

/** The flat front with its rounded edge. */
function face(m: Mesher, w: number, h: number, radius: number, bevel: number, base: boolean) {
  const flat = (x: number, y: number): [number, number] =>
    base ? [0.5 - x / w, 0.5 - y / h] : [x / w + 0.5, y / h + 0.5];
  const rings = Array.from({ length: ROUND + 1 }, (_, i) => {
    const a = (i / ROUND) * (Math.PI / 2);
    const inset = bevel * (1 - Math.cos(a));
    const z = -bevel * (1 - Math.sin(a));
    return sidesOf(w - inset * 2, h - inset * 2, Math.max(radius - inset, 0.01)).map((side) =>
      side.map(({ x, y, nx, ny }): Vertex => {
        const n: Vertex['n'] = [nx * Math.cos(a), ny * Math.cos(a), Math.sin(a)];
        return { p: [x, y, z], n, uv: flat(x, y) };
      }),
    );
  });
  for (let s = 0; s < 4; s++) m.strips(rings.map((ring) => ring[s]!));
  const rim = rings[ROUND]!.flatMap((side) => side.slice(0, -1));
  m.fan(
    rim.map((v) => ({ ...v, n: [0, 0, 1] })),
    { p: [0, 0, 0], n: [0, 0, 1], uv: [0.5, 0.5] },
  );
}

/** The closed end seen from inside, darker towards the corners. Reads upright from below. */
function ceiling(m: Mesher, w: number, h: number, z: number, dark: number) {
  const reach = Math.min(w, h) * 0.22;
  const ring = (inset: number, light: number) => {
    const points = sidesOf(w - inset * 2, h - inset * 2, 0.04 + inset * 0.4).flatMap((side) =>
      side.slice(0, -1).map(({ x, y }): Vertex => ({ ...under(x, y, w, h, z), light })),
    );
    return [...points, points[0]!];
  };
  m.strips([ring(0, dark), ring(reach * 0.3, (1 + dark) / 2), ring(reach, 1)], true);
  m.fan(ring(reach, 1).slice(0, -1), under(0, 0, w, h, z), true);
}
const under = (x: number, y: number, w: number, h: number, z: number): Vertex => ({
  p: [x, y, z],
  n: [0, 0, -1],
  uv: [x / w + 0.5, 0.5 - y / h],
});

const level = (side: EdgePoint[], z: number, dir: 1 | -1): Vertex[] =>
  side.map(({ x, y }) => ({ p: [x, y, z], n: [0, 0, dir] }));
const inward = (side: EdgePoint[], z: number, light: number): Vertex[] =>
  side.map(({ x, y, nx, ny }) => ({ p: [x, y, z], n: [-nx, -ny, 0], cm: [x + y, z], light }));

/** A row of points on the outside of a wall. `v` is 0 at the rim and 1 at the face. */
const wall = (side: EdgePoint[], row: number, z: number, v: 0 | 1, base: boolean): Vertex[] =>
  side.map(({ x, y, nx, ny, along, cm }) => ({
    p: [x, y, z],
    n: [nx, ny, 0],
    uv: base ? [1 - along, 1 - (row + v) / 4] : [along, 1 - (row + 1 - v) / 4],
    cm: [cm, z],
  }));

export interface SleeveShape {
  w: number;
  h: number;
  d: number;
  board: number;
  /** The end things come out of: 1 is the top, -1 the bottom. */
  mouth: 1 | -1;
  /** Close the other end. */
  closed?: boolean;
  /** Radius of a half-moon cut in the front of the mouth, for a thumb. */
  notch?: number;
}

/**
 * A flat tube to slide things out of.
 * Slots: front, sides, inside, back, rim. Sides use rows 0 and 2 of the sheet.
 */
export function sleeve(o: SleeveShape): BufferGeometry {
  const { w, h, d, board, mouth, closed = false, notch = 0 } = o;
  const m = new Mesher();
  const radius = Math.min(0.14, d * 0.2);
  const outer = around(w, d, radius);
  const inner = around(w - board * 2, d - board * 2, Math.max(0.02, radius - board));
  const cut = (p: Around) =>
    p.part === 0 && notch > 0 && Math.abs(p.x) < notch ? Math.sqrt(notch * notch - p.x * p.x) : 0;
  const end = (p: Around, y: 1 | -1) => y * (h / 2 - (y === mouth ? cut(p) : 0));

  for (const part of [0, 1, 2, 3]) {
    // 0 front, 1 right, 2 back, 3 left.
    m.use([FACE, SIDE, CEILING, SIDE][part]!);
    const points = outer.filter((p) => p.part === part);
    const place = (p: Around, y: 1 | -1): Vertex => {
      const at = end(p, y);
      const v = at / h + 0.5;
      const uv: Vertex['uv'] = {
        0: [p.x / w + 0.5, v],
        1: [v, 1 - (0.5 - p.z / d) / 4],
        2: [0.5 - p.x / w, v],
        3: [1 - v, 1 - (2.5 - p.z / d) / 4],
      }[part as 0 | 1 | 2 | 3] as [number, number];
      return { p: [p.x, at, p.z], n: [p.nx, 0, p.nz], uv, cm: [p.cm, at] };
    };
    m.strips([points.map((p) => place(p, -1)), points.map((p) => place(p, 1))]);
  }
  m.use(INNER);
  const hollow = (p: Around, y: number, light: number): Vertex => ({
    p: [p.x, y, p.z],
    n: [-p.nx, 0, -p.nz],
    cm: [p.cm, y],
    light,
  });
  const loop = [...inner, inner[0]!];
  const far = closed ? 0.16 : 0.9;
  const depths = [
    { y: (p: Around) => end(p, mouth), light: 0.9 },
    { y: () => mouth * Math.max(h / 2 - 3, h / 6), light: 0.42 },
    { y: () => mouth * Math.min(2 - h / 2, -h / 6), light: closed ? 0.2 : 0.5 },
    { y: (p: Around) => end(p, mouth === 1 ? -1 : 1), light: far },
  ];
  m.strips(
    depths.map(({ y, light }) => loop.map((p) => hollow(p, y(p), light))),
    mouth === -1,
  );
  m.use(EDGE);
  const rim = (ring: Around[], y: 1 | -1): Vertex[] =>
    [...ring, ring[0]!].map((p) => ({ p: [p.x, end(p, y), p.z], n: [0, y, 0], cm: [p.x, p.z] }));
  for (const y of [1, -1] as const) {
    if (closed && y !== mouth)
      m.fan(rim(outer, y).slice(0, -1), { p: [0, (y * h) / 2, 0], n: [0, y, 0] }, y < 0);
    else m.strips([rim(outer, y), rim(inner, y)], y < 0);
  }
  return m.build();
}

interface Around {
  x: number;
  z: number;
  nx: number;
  nz: number;
  part: number;
  cm: number;
}

/** Round the outside of a flat tube seen from below: front (+Z), right, back, left. */
function around(w: number, d: number, radius: number): Around[] {
  const [bottom, right, top, left] = ((s) => [s[3]!, s[0]!, s[1]!, s[2]!])(sidesOf(w, d, radius));
  // The outline's -Y becomes the front, so it runs to the right when seen from there.
  return [bottom, right, top, left].flatMap((side, part) => {
    const points = part === 0 ? divided(side!) : side!;
    return points.map((p) => ({ x: p.x, z: -p.y, nx: p.nx, nz: -p.ny, part, cm: p.cm }));
  });
}

/** Adds points along the straight middle of a side, so a curve can be cut in it. */
function divided(side: EdgePoint[]): EdgePoint[] {
  const half = side.length / 2;
  const [a, b] = [side[half - 1]!, side[half]!];
  const count = 40;
  const between = Array.from({ length: count - 1 }, (_, i) => {
    const t = (i + 1) / count;
    const mix = (p: number, q: number) => p + (q - p) * t;
    return {
      ...a,
      x: mix(a.x, b.x),
      y: mix(a.y, b.y),
      along: mix(a.along, b.along),
      cm: mix(a.cm, b.cm),
    };
  });
  return [...side.slice(0, half), ...between, ...side.slice(half)];
}

/**
 * A thin flap, hinged along y = 0 and reaching up to y = h, with rounded free
 * corners. Slots: front, edge, back.
 */
export function flap(w: number, h: number, thick: number, radius: number): BufferGeometry {
  const m = new Mesher();
  const steps = 10;
  const arc = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * (Math.PI / 2));
  const corner = { x: w / 2 - radius, y: h - radius };
  const ring = [
    { x: -w / 2, y: 0, nx: -1, ny: 0 },
    { x: w / 2, y: 0, nx: 1, ny: 0 },
    ...arc.map((a) => rounded(corner.x, corner.y, radius, a)),
    ...arc.map((a) => rounded(-corner.x, corner.y, radius, a + Math.PI / 2)),
  ];
  const place = (z: number, dir: 1 | -1) =>
    ring.map(({ x, y }): Vertex => ({ p: [x, y, z], n: [0, 0, dir], uv: [x / w + 0.5, y / h] }));
  const centre = (z: number, dir: 1 | -1): Vertex => ({
    p: [0, h / 2, z],
    n: [0, 0, dir],
    uv: [0.5, 0.5],
  });
  m.use(0);
  m.fan(place(0, 1), centre(0, 1));
  m.use(1);
  const side = (z: number) =>
    [...ring.slice(1), ring[0]!].map(({ x, y, nx, ny }): Vertex => ({
      p: [x, y, z],
      n: [nx, ny, 0],
      cm: [x + y, z],
    }));
  m.strips([side(-thick), side(0)]);
  m.use(2);
  m.fan(place(-thick, -1), centre(-thick, -1), true);
  return m.build();
}
const rounded = (x: number, y: number, r: number, a: number) => ({
  x: x + Math.cos(a) * r,
  y: y + Math.sin(a) * r,
  nx: Math.cos(a),
  ny: Math.sin(a),
});
