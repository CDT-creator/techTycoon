import { ExtrudeGeometry, Group, Mesh, Path, Shape } from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BoxDesign } from '../../design/types';
import { outline } from '../solid';
import { Mesher, type Vertex } from './mesher';
import { paperUv } from './paperUv';
import { strip } from './ribbon';
import type { BoxSize } from './size';
import type { Skin } from './skin';
import { trayLook } from './stock';

/** How far the screen stands above the tray. */
const PROUD = 0.1;

export interface Tray {
  /** The top surface is at z = 0. */
  group: Group;
  /** The middle of the phone when it lies in the tray. */
  seat: Group;
}

/** The insert that holds the phone, with a recess cut to its shape. */
export function makeTray(
  size: BoxSize,
  box: BoxDesign,
  paper: Skin['paper'],
  w: number,
  h: number,
): Tray {
  const { phone } = size;
  const { lip, gap } = trayLook(box.tray);
  const depth = phone.t + phone.bump + 0.05 - PROUD;
  const hole = { w: phone.w + gap * 2, h: phone.h + gap * 2, r: phone.r + gap };
  const thumb = Math.min(0.75, (w - hole.w) / 2 - lip - 0.12);

  const group = new Group();
  const shape = trace(new Shape(), w, h, 0.12, 0);
  shape.holes.push(trace(new Path(), hole.w, hole.h, hole.r, thumb));
  const bevel = Math.max(lip, 0.02);
  const block = toCreasedNormals(
    new ExtrudeGeometry(shape, {
      depth: depth - bevel,
      curveSegments: 10,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: lip > 0.1 ? 5 : 2,
    }),
    0.7,
  );
  // The far side of the bevel is under the tray, where nobody looks.
  block.translate(0, 0, -depth);
  paperUv(block, (x, y, z) => {
    const inside = Math.abs(x) < w / 2 - 0.1 && Math.abs(y) < h / 2 - 0.1;
    return inside ? 1 + Math.min(0, z / depth) * 0.55 : 1;
  });
  group.add(new Mesh(block, paper.tray), new Mesh(floor(hole, thumb, -depth), paper.tray));

  if (box.ribbon) {
    const y = -phone.h * 0.27;
    const edge = hole.w / 2;
    const tail = Math.min(1.1, (w - hole.w) / 2 - 0.1);
    group.add(
      new Mesh(
        strip(
          [
            ...[-0.86, -0.4, 0, 0.4, 0.8].map((x): [number, number] => [edge * x, -depth + 0.025]),
            [edge - 0.2, -depth + 0.03],
            [edge - 0.05, -depth + 0.12],
            [edge - 0.03, -0.14],
            [edge + 0.05, 0.02],
            [edge + tail * 0.4, 0.05],
            [edge + tail, 0.09],
          ],
          1.1,
          y,
        ),
        paper.ribbon,
      ),
    );
  }
  const seat = new Group();
  seat.position.z = PROUD - phone.t / 2;
  group.add(seat);
  return { group, seat };
}

/** A rounded rectangle, with optional half-moon notches in the long sides for fingers. */
function trace<T extends Path>(path: T, w: number, h: number, r: number, notch: number): T {
  const [x, y] = [w / 2, h / 2];
  const reach = 1.15;
  path.moveTo(x, -y + r);
  if (notch > 0.15) {
    path.lineTo(x, -reach);
    path.bezierCurveTo(x + notch * 0.1, -reach * 0.7, x + notch, -reach * 0.62, x + notch, 0);
    path.bezierCurveTo(x + notch, reach * 0.62, x + notch * 0.1, reach * 0.7, x, reach);
  }
  path.lineTo(x, y - r);
  path.quadraticCurveTo(x, y, x - r, y);
  path.lineTo(-x + r, y);
  path.quadraticCurveTo(-x, y, -x, y - r);
  if (notch > 0.15) {
    path.lineTo(-x, reach);
    path.bezierCurveTo(-x - notch * 0.1, reach * 0.7, -x - notch, reach * 0.62, -x - notch, 0);
    path.bezierCurveTo(-x - notch, -reach * 0.62, -x - notch * 0.1, -reach * 0.7, -x, -reach);
  }
  path.lineTo(-x, -y + r);
  path.quadraticCurveTo(-x, -y, -x + r, -y);
  path.lineTo(x - r, -y);
  path.quadraticCurveTo(x, -y, x, -y + r);
  return path;
}

/** The bottom of the recess, darker towards its edges. */
function floor(hole: { w: number; h: number; r: number }, thumb: number, z: number) {
  const m = new Mesher();
  const over = Math.max(0, thumb) + 0.05;
  const ring = (inset: number, light: number): Vertex[] => {
    const points = outline(hole.w + (over - inset) * 2, hole.h + (0.05 - inset) * 2, hole.r);
    return points.map(({ x, y }) => ({ p: [x, y, z], n: [0, 0, 1], light }));
  };
  const rings = [ring(0, 0.4), ring(0.8, 0.52), ring(1.6, 0.68), ring(2.8, 0.76)];
  m.strips(rings.map((r) => [...r, r[0]!]));
  m.fan(rings.at(-1)!, { p: [0, 0, z], n: [0, 0, 1], light: 0.78 });
  return m.build();
}
