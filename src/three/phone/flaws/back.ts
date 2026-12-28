import {
  type Material,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShapeGeometry,
  Shape,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cameraLayout } from '../../../design/layout';
import type { Hex } from '../../../design/types';
import { random } from '../../grain';
import { solid } from '../../solid';
import { dome, grainFlat } from '../../surface';
import { isLight } from '../brand';
import { backMaterial } from '../pattern';
import { insetAt } from '../shape';
import { behind, type Flaw, near, type Subject } from './flaw';
import { darkness, dull, flecks } from './marks';

/** Faults that are seen from behind, or along the edge. */

/** Lays detail and pattern over a loose piece of the back just as they lie on the whole of it. */
function likeTheBack(g: PlaneGeometry | ShapeGeometry, { design, shape }: Subject): Mesh {
  const at = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < at.count; i++)
    uv.setXY(i, at.getX(i) / shape.width + 0.5, at.getY(i) / shape.height + 0.5);
  return new Mesh(dome(grainFlat(g)), backMaterial(design) as Material);
}

/** The battery presses from inside, so the back is no longer flat. */
export function bulge(s: Subject): Flaw {
  const { width, height, half } = s.shape;
  const [rise, middle] = [4.2, -height * 0.06];
  const g = new PlaneGeometry(width * 0.9, height * 0.66, 48, 72).translate(0, middle, 0);
  const at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [x, y] = [at.getX(i) / (width * 0.3), (at.getY(i) - middle) / (height * 0.17)];
    // Its rim lies a hair below the back, so it grows out of it without an edge.
    at.setZ(i, half - 0.1 + rise * Math.exp(-(x * x + y * y)));
  }
  g.computeVertexNormals();
  const top = new Vector3(0, middle, -half - rise);
  return {
    back: () => [likeTheBack(g, s)],
    raise: rise * 0.9,
    view: near(top, behind(s.eye, 1.53), 0.1, 4.2, height * 0.066),
    at: top,
  };
}

/** Splinters have come off along the camera, and a crack or two runs on. */
export function chip(s: Subject): Flaw {
  const { design, shape } = s;
  const { bounds, lenses } = cameraLayout(design);
  const lens = lenses[0]!;
  const next = random(23);
  const z = shape.half + 0.03;
  const [cx, cy] = [bounds.x, bounds.y];
  const [rx, ry] = [bounds.width / 2 + 0.5, bounds.height / 2 + 0.5];
  // Along the lower side, towards the middle of the back, where there is room to see it.
  const from = -Math.PI * 0.72;
  const splinters = flecks(
    {
      count: 13,
      seed: 31,
      size: [0.5, 1.9],
      place: (a) => {
        const angle = from + a * Math.PI * 0.5;
        return { x: cx + Math.cos(angle) * rx * 1.02, y: cy + Math.sin(angle) * ry * 1.02, z };
      },
    },
    7,
  );
  const cracks = [0.22, 0.45].map((share, i) => {
    const angle = from + share * Math.PI * 0.5;
    const points = [new Vector2(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry)];
    for (let k = 1; k < 7; k++) {
      const [turn, long] = [angle + (next() - 0.5) * 0.9, 1.4 + next() * (i ? 1.5 : 2.6)];
      const last = points.at(-1)!;
      points.push(new Vector2(last.x + Math.cos(turn) * long, last.y + Math.sin(turn) * long));
    }
    const side = points.map((p, k) => new Vector2(p.x + 0.17 * (1 - k / 7), p.y));
    return new ShapeGeometry(new Shape([...points, ...side.reverse()])).translate(0, 0, z);
  });
  const middle = from + Math.PI * 0.25;
  const at = new Vector3(-(cx + Math.cos(middle) * rx), cy + Math.sin(middle) * ry, -shape.half);
  return {
    back: () => [
      new Mesh(
        mergeGeometries([splinters, ...cracks]),
        dull(isLight(design) ? '#4b5057' : '#f1efe9', 0.5),
      ),
    ],
    view: near(at, behind(s.eye, 0.34), 0.14, 3.6 + lens.r * 0.05, 3.4),
    at,
  };
}

/** The back has shrunk, so a line of what lies under it shows along the frame, wider at one corner. */
export function shrink(s: Subject): Flaw {
  const { shape, eye } = s;
  const { width, height, radius, half } = shape;
  const edge = Math.min(...shape.back.map((p) => p.inset));
  const ring = solid({
    width,
    height,
    radius,
    profile: [
      { inset: edge + 0.9, z: 0 },
      { inset: edge, z: 0 },
    ],
  });
  const at = ring.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [x, y] = [at.getX(i), at.getY(i)];
    at.setZ(i, 0.05 - shape.backZ(insetAt(x, y, width, height, radius)));
  }
  ring.computeVertexNormals();
  const corner = new Vector3((-eye * width) / 2 + eye * (edge + 0.5), height * 0.3, -half);
  return {
    back: () => [new Mesh(ring, dull('#f4efe4', 0.7))],
    view: near(corner, behind(eye, 0.5), 0.24, 3.6, 3.4),
    at: corner,
  };
}

/** Two batches of the same paint, one below the other. */
export function shades(s: Subject): Flaw {
  const { design, shape, eye } = s;
  const { back } = design;
  const at = new Vector3((-eye * shape.width) / 4, -shape.height * 0.14, -shape.half);
  return {
    painted: {
      ...design,
      back: { ...back, pattern: 'twotone', colour2: faded(back.colour), patternStrength: 1 },
    },
    view: near(at, behind(eye, 0.4), 0.12, 5.6, 5.6),
    at,
  };
}
/** The same colour as it comes out of the next tin. */
function faded(colour: Hex): Hex {
  const parts = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  const light = parts.reduce((a, b) => a + b, 0) / 3 > 128;
  // Darker where it is light, lighter where it is dark, and warmer either way.
  const [r, g, b] = parts.map((v, i) => (light ? v * 0.87 : v * 1.22 + 8) + [6, 1, -5][i]!);
  const two = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0');
  return `#${two(r!)}${two(g!)}${two(b!)}`;
}

/** Hair-thin scratches along the side of the frame. */
export function scratch(s: Subject): Flaw {
  const { shape, eye } = s;
  const { width, height, wall } = shape;
  const next = random(17);
  const [low, deep] = [wall.from + (wall.to - wall.from) * 0.2, (wall.to - wall.from) * 0.6];
  const strokes = Array.from({ length: 26 }, () => {
    const [long, thick] = [3 + next() * 15, 0.05 + next() * 0.09];
    return new PlaneGeometry(long, thick)
      .rotateZ(Math.PI / 2 + (next() - 0.5) * 0.5)
      .rotateY((-eye * Math.PI) / 2)
      .translate(
        (-eye * width) / 2 - eye * 0.03,
        height * (0.02 + 0.3 * next()),
        low + deep * next(),
      );
  });
  const look = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.62 });
  const at = new Vector3((-eye * width) / 2, height * 0.17, 0);
  return {
    front: () => [new Mesh(mergeGeometries(strokes), look)],
    view: near(at, -eye * 1.3, 0.2, 3.4, 3.6),
    at,
  };
}

/** One of the rings has not been set straight. */
export function crooked({ design, shape, eye }: Subject): Flaw | null {
  const { bounds, lenses } = cameraLayout(design);
  const lens = lenses[1];
  if (!lens) return null;
  const window = Math.max(3.2, Math.max(bounds.width, bounds.height) * 0.1 + 1);
  const middle = new Vector3(-bounds.x, bounds.y, -shape.half);
  return {
    camera: 'crooked',
    view: near(middle, behind(eye, 0.3), 0.14, window),
    at: new Vector3(-lens.x, lens.y, -shape.half),
  };
}

/** The cover over the lens has stopped half way. */
export function rail({ design, shape, eye }: Subject): Flaw | null {
  const { lid, lenses, plates } = cameraLayout(design);
  if (!lid) return null;
  const { x, y, width } = plates[0]!;
  const at = new Vector3(-(lid.x + lenses[0]!.x) / 2, lid.y, -shape.half);
  return {
    camera: 'half',
    view: near(new Vector3(-x, y, -shape.half), behind(eye, 0.34), 0.16, width * 0.1 + 1.6, 3.4),
    at,
  };
}

/** The clips of a back that comes off do not hold it down. */
export function creak({ shape, eye }: Subject): Flaw {
  const { width, height, half } = shape;
  const at = new Vector3((-eye * width) / 2, height * 0.24, -half - 0.6);
  return {
    front: () => [darkness(shape, -half + 0.6, half - 1.2)],
    lid: 1.5,
    view: near(at, behind(eye, 1.14), 0.2, 3.6, 3.6),
    at,
  };
}

/** Half of the logo has stayed on somebody's thumb. */
export function rubs(
  s: Subject & { logo: { x: number; y: number; width: number; height: number } | null },
): Flaw | null {
  const { shape, eye, logo } = s;
  if (!logo) return null;
  const next = random(41);
  const { x, y, width, height } = logo;
  // A ragged edge down the middle, slanting as a thumb goes.
  const edge = Array.from({ length: 15 }, (_, i) => {
    const up = i / 14;
    return new Vector2(
      x + width * (0.16 - 0.34 * up) + (next() - 0.5) * width * 0.13,
      y + (up - 0.5) * (height + 2),
    );
  });
  const far = x + width / 2 + 1.5;
  const gone = new Shape([
    ...edge,
    new Vector2(far, y + height / 2 + 1),
    new Vector2(far, y - height / 2 - 1),
  ]);
  const cover = likeTheBack(new ShapeGeometry(gone).translate(0, 0, shape.half + 0.09), s);
  const at = new Vector3(-(x + width * 0.12), y, -shape.half);
  const window = Math.max(3, width * 0.1 + 1.4);
  return { back: () => [cover], view: near(at, behind(eye, 0.3), 0.14, window, window * 0.92), at };
}
