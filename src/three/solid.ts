import { BufferGeometry, Float32BufferAttribute } from 'three';

/**
 * Builds smooth, manufactured-looking solids from a rounded outline and an edge
 * profile: phone bodies, screens, camera housings, keys and boxes.
 *
 * The outline lies in the XY plane, centred on the origin, counter-clockwise
 * seen from +Z. The profile runs from the back (-Z) to the front (+Z); every
 * point says how far in from the outline it sits (`inset`) and at what depth.
 */
export interface OutlinePoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
}
export interface ProfilePoint {
  inset: number;
  z: number;
  /** Start a new smoothing group here, giving a crisp edge. */
  sharp?: boolean;
}

/** Points per corner. All rings of a solid share it, so they join up. */
const CORNER_STEPS = 14;

/**
 * Rounded rectangle. `squircle` 2 is a circular corner, about 2.6 gives the
 * softer, continuous corner used on modern devices.
 */
export function outline(
  width: number,
  height: number,
  radius: number,
  squircle = 2.5,
  steps = CORNER_STEPS,
): OutlinePoint[] {
  const r = Math.max(1e-4, Math.min(radius, width / 2, height / 2));
  const cx = width / 2 - r;
  const cy = height / 2 - r;
  const points: OutlinePoint[] = [];
  const corners = [
    [cx, cy, 0],
    [-cx, cy, 1],
    [-cx, -cy, 2],
    [cx, -cy, 3],
  ] as const;
  for (const [ox, oy, quarter] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * (Math.PI / 2);
      const c = Math.cos(a);
      const s = Math.sin(a);
      const e = 2 / squircle;
      const px = r * Math.pow(Math.max(c, 0), e);
      const py = r * Math.pow(Math.max(s, 0), e);
      // Normal of the superellipse |x|^n + |y|^n = r^n.
      let nx = Math.pow(px / r, squircle - 1);
      let ny = Math.pow(py / r, squircle - 1);
      const len = Math.hypot(nx, ny) || 1;
      nx /= len;
      ny /= len;
      const turn = quarter * (Math.PI / 2);
      const ct = Math.round(Math.cos(turn));
      const st = Math.round(Math.sin(turn));
      points.push({
        x: ox + px * ct - py * st,
        y: oy + px * st + py * ct,
        nx: nx * ct - ny * st,
        ny: nx * st + ny * ct,
      });
    }
  }
  return points;
}

export interface SolidOptions {
  width: number;
  height: number;
  radius: number;
  squircle?: number;
  profile: ProfilePoint[];
  /** Close the front (+Z) or back (-Z) end with a flat cap. */
  capFront?: boolean;
  capBack?: boolean;
}

/**
 * UVs are planar across the whole outline (0..1 left to right, bottom to top),
 * so a texture lies flat over the face and runs on round the edges.
 */
export function solid(o: SolidOptions): BufferGeometry {
  const { width, height, radius, squircle = 2.5, profile } = o;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];

  const ringAt = (p: ProfilePoint) =>
    outline(width - 2 * p.inset, height - 2 * p.inset, Math.max(radius - p.inset, 0.01), squircle);

  // Direction of each profile segment, turned outwards.
  const segment = (i: number) => {
    const a = profile[i]!;
    const b = profile[i + 1]!;
    const dz = b.z - a.z;
    const di = b.inset - a.inset;
    const len = Math.hypot(dz, di) || 1;
    return { out: dz / len, up: di / len };
  };

  const pushRing = (p: ProfilePoint, out: number, up: number) => {
    const start = positions.length / 3;
    for (const q of ringAt(p)) {
      positions.push(q.x, q.y, p.z);
      normals.push(q.nx * out, q.ny * out, up);
      uvs.push(q.x / width + 0.5, q.y / height + 0.5);
    }
    return start;
  };

  const count = 4 * (CORNER_STEPS + 1);
  for (let i = 0; i < profile.length - 1; i++) {
    const s = segment(i);
    const blend = (j: number) => {
      // Average with the neighbouring segment unless the edge is sharp.
      if (j < 0 || j >= profile.length - 1) return s;
      const n = segment(j);
      const out = s.out + n.out;
      const up = s.up + n.up;
      const len = Math.hypot(out, up) || 1;
      return { out: out / len, up: up / len };
    };
    const a = profile[i]!;
    const b = profile[i + 1]!;
    const na = a.sharp ? s : blend(i - 1);
    const nb = b.sharp ? s : blend(i + 1);
    const ra = pushRing(a, na.out, na.up);
    const rb = pushRing(b, nb.out, nb.up);
    for (let k = 0; k < count; k++) {
      const n = (k + 1) % count;
      index.push(ra + k, ra + n, rb + n, ra + k, rb + n, rb + k);
    }
  }

  const cap = (p: ProfilePoint, dir: 1 | -1) => {
    const centre = positions.length / 3;
    positions.push(0, 0, p.z);
    normals.push(0, 0, dir);
    uvs.push(0.5, 0.5);
    const start = pushRing(p, 0, dir);
    for (let k = 0; k < count; k++) {
      const n = (k + 1) % count;
      if (dir === 1) index.push(centre, start + k, start + n);
      else index.push(centre, start + n, start + k);
    }
  };
  if (o.capBack) cap(profile[0]!, -1);
  if (o.capFront) cap(profile[profile.length - 1]!, 1);

  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  return g;
}

/** A quarter-round edge from (inset0, z0) to (inset1, z1). */
export function roundEdge(
  inset0: number,
  z0: number,
  inset1: number,
  z1: number,
  /** true: leaves vertically then turns in. false: the other way round. */
  outFirst: boolean,
  steps = 6,
): ProfilePoint[] {
  const pts: ProfilePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2);
    const u = outFirst ? 1 - Math.cos(a) : Math.sin(a);
    const v = outFirst ? Math.sin(a) : 1 - Math.cos(a);
    pts.push({ inset: inset0 + (inset1 - inset0) * u, z: z0 + (z1 - z0) * v });
  }
  return pts;
}

/** A slab with rounded or chamfered top and bottom edges, centred on z = 0. */
export function slab(
  width: number,
  height: number,
  depth: number,
  radius: number,
  edge: number,
  squircle = 2.5,
): BufferGeometry {
  const e = Math.min(edge, depth / 2, width / 2, height / 2);
  const h = depth / 2;
  return solid({
    width,
    height,
    radius,
    squircle,
    profile: [...roundEdge(e, -h, 0, -h + e, false), ...roundEdge(0, h - e, e, h, true)],
    capBack: true,
    capFront: true,
  });
}
