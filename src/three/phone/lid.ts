import {
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from 'three';
import type { BodyShape } from './shape';

/**
 * A back that does not close: the first phone that works, with the cables of its makers still hanging out
 * of it. All lengths in millimetres.
 */

/** How far the back of a prototype stands open along one side. Wider than the figure says, or nobody would see it. */
export const AJAR = 5.2;

/** The back turns about the long side that is further from the eye. `side` is 1 where the camera is on the right. */
export function openLid(rear: Group, shape: BodyShape, side: number, open: number) {
  const angle = -side * Math.asin(Math.min(1, open / shape.width));
  const hinge = new Vector3((side * shape.width) / 2, 0, -shape.half);
  const moved = hinge.clone().applyAxisAngle(new Vector3(0, 1, 0), angle);
  rear.rotation.y = Math.PI + angle;
  rear.position.add(hinge.sub(moved));
}

/** Their colours, where on the edge they come out as a share of the height, and how far they hang out. */
const WIRES: [colour: string, at: number, out: number][] = [
  ['#c8372d', 0.2, 21],
  ['#1c1c1e', 0.185, 17],
  ['#e8b92e', 0.12, 27],
  ['#2f6fc0', 0.105, 23],
  ['#e9e5da', 0.02, 19],
  ['#3f9a55', 0.005, 25],
];

/** Thin cables from the board to the bench, out through the gap and down. */
export function wires(shape: BodyShape, side: number): Group {
  const g = new Group();
  const edge = (-side * shape.width) / 2;
  const away = (x: number) => edge - side * x;
  for (const [colour, share, out] of WIRES) {
    const y = shape.height * share;
    const path = new CatmullRomCurve3([
      new Vector3(away(-9), y + 2, -shape.half + 1.2),
      new Vector3(away(-1.5), y + 1.5, -shape.half - 0.8),
      new Vector3(away(out * 0.45), y - 1, -shape.half - 3.4),
      new Vector3(away(out * 0.86), y - 18, -shape.half - 6),
      new Vector3(away(out), y - 52, -shape.half - 5),
      new Vector3(away(out * 0.8), -shape.height * 0.78, -shape.half),
    ]);
    const m = new MeshStandardMaterial({ color: new Color(colour), roughness: 0.42 });
    g.add(new Mesh(new TubeGeometry(path, 48, 0.62, 8), m));
  }
  return g;
}
