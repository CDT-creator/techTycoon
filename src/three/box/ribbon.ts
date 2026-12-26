import { type BufferGeometry, CatmullRomCurve3, Vector3 } from 'three';
import { Mesher, type Vertex } from './mesher';

/** A flat ribbon that follows a path in X and Z and is `width` wide along Y. */
export function strip(
  path: [number, number][],
  width: number,
  y = 0,
  /** Cut a V out of the far end. */
  tail = true,
): BufferGeometry {
  const curve = new CatmullRomCurve3(
    path.map(([x, z]) => new Vector3(x, 0, z)),
    false,
    'centripetal',
  );
  const steps = path.length * 5;
  const long = curve.getLength();
  const rows: [Vertex[], Vertex[], Vertex[]] = [[], [], []];
  for (let i = 0; i <= steps; i++) {
    const p = curve.getPointAt(i / steps);
    const t = curve.getTangentAt(i / steps);
    const n: Vertex['n'] = [-t.z, 0, t.x];
    const last = i === steps && tail;
    [-1, 0, 1].forEach((side, r) => {
      const back = last && side === 0 ? width * 0.32 : 0;
      rows[r]!.push({
        p: [p.x - t.x * back, y + (side * width) / 2, p.z - t.z * back],
        n,
        cm: [(side * width) / 2, (i / steps) * long],
      });
    });
  }
  const m = new Mesher();
  m.strips(rows);
  return m.build();
}
