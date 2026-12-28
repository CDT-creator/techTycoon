import { Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { frontLayout } from '../../../design/layout';
import { random } from '../../grain';
import { LETTER_RAISE } from '../keyPrint';
import type { Flaw, Subject } from './flaw';
import { near } from './flaw';
import { darkness, dull, flecks, painted } from './marks';

/** Faults that are seen from the front. */

/** How far the glass stands off the frame at its worst. */
const GAP = 1.15;
/** What lies behind the glass, seen through the gap. */
const inTheGap = ({ shape }: Subject) => darkness(shape, shape.half - 2.4, shape.half - 0.55);

/** A gap along the left side. The right side still holds. */
export function seam(s: Subject): Flaw {
  const { width, height, half } = s.shape;
  const at = new Vector3(-width / 2, height * 0.31, half);
  return {
    front: () => [inTheGap(s)],
    glass: {
      hinge: new Vector3(width / 2, 0, half),
      axis: new Vector3(0, 1, 0),
      angle: GAP / width,
    },
    view: near(at, -0.84, 0.14, 2.9, 2.7),
    at,
  };
}

/** The glass lifts at its upper left corner, and nowhere else. */
export function lift(s: Subject): Flaw {
  const { width, height, half, radius } = s.shape;
  const corner = new Vector3(-width / 2 + radius * 0.3, height / 2 - radius * 0.3, half);
  return {
    front: () => [inTheGap(s)],
    glass: {
      hinge: new Vector3(width * 0.2, -height * 0.1, half),
      axis: new Vector3(height, width, 0).normalize(),
      angle: (GAP * 2.6) / Math.hypot(width * 0.7, height * 0.6),
    },
    view: near(corner, -1.12, 0.36, 3, 2.7),
    at: corner,
  };
}

/** One column of dots that does not do as it is told. */
export function line({ design, shape }: Subject): Flaw {
  const { x, y, width, height } = frontLayout(design).screen;
  const across = x + width * 0.3;
  const stroke = (wide: number, colour: string, opacity: number, shift = 0) => {
    const look = new MeshBasicMaterial({
      color: colour,
      transparent: true,
      opacity,
      toneMapped: false,
    });
    const mesh = new Mesh(new PlaneGeometry(wide, height), look);
    mesh.position.set(across + shift, y, shape.half + 0.06);
    mesh.renderOrder = 3;
    return mesh;
  };
  const at = new Vector3(across, y + height * 0.24, shape.half);
  return {
    front: () => [stroke(0.34, '#7dff9c', 0.95), stroke(1.1, '#ff5fd2', 0.28, 0.5)],
    view: near(
      new Vector3(x, y + height * 0.2, shape.half),
      -0.16,
      0.08,
      shape.width / 10 + 1,
      5.4,
    ),
    at,
  };
}

/** Water has come in under the glass and stands in a corner of the screen. */
export function leak({ design, shape }: Subject): Flaw {
  const { x, y, width, height } = frontLayout(design).screen;
  const reach = width * 0.78;
  const [right, foot] = [x + width / 2, y - height / 2];
  const at = new Vector3(right - reach * 0.36, foot + reach * 0.3, shape.half);
  const water = () => {
    const wet = painted(reach, reach, 1, wetGlass);
    wet.position.set(right - reach / 2, foot + reach / 2, shape.half + 0.04);
    return [wet];
  };
  return { front: water, view: near(at, 0.34, 0.12, 4.4, 4.1), at };
}

/** Mist that is thickest in the lower right corner, and drops that have run together in it. */
function wetGlass(c: CanvasRenderingContext2D, size: number) {
  const mist = c.createRadialGradient(size, size, 0, size, size, size);
  mist.addColorStop(0, 'rgba(218,232,238,0.82)');
  mist.addColorStop(0.5, 'rgba(218,232,238,0.42)');
  mist.addColorStop(1, 'rgba(218,232,238,0)');
  c.fillStyle = mist;
  c.fillRect(0, 0, size, size);
  const next = random(11);
  for (let i = 0; i < 90; i++) {
    const r = size * (0.006 + 0.034 * next() ** 3);
    drop(c, size * (1 - 0.92 * next() ** 1.5) - r, size * (1 - 0.92 * next() ** 1.5) - r, r);
  }
}

/** One drop: dark along its upper edge, light along the lower one, with a window in it. */
function drop(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const body = c.createLinearGradient(x, y - r, x, y + r);
  body.addColorStop(0, 'rgba(18,34,44,0.62)');
  body.addColorStop(0.5, 'rgba(120,150,164,0.3)');
  body.addColorStop(1, 'rgba(244,252,255,0.9)');
  c.fillStyle = body;
  c.beginPath();
  c.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(12,24,32,0.4)';
  c.lineWidth = r * 0.12;
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.95)';
  c.beginPath();
  c.ellipse(x - r * 0.34, y - r * 0.42, r * 0.2, r * 0.13, -0.6, 0, Math.PI * 2);
  c.fill();
}

/** The seal that opens a phone with its reader under the glass, and a finger that it has not known. */
export function reader({ design, shape }: Subject): Flaw {
  const { x, y, width, height } = frontLayout(design).screen;
  // Where `fronts/seal.ts` draws it.
  const spot = new Vector3(x, y - height * 0.29, shape.half + 0.05);
  const print = () => {
    const lit = painted(width * 0.7, width * 0.7, 1, missed);
    lit.position.copy(spot);
    return [lit];
  };
  return { front: print, view: near(spot, -0.14, 0.06, shape.width / 10 + 0.4, 4.4), at: spot };
}

/** A red ring round the seal, and beside it the print of the finger that lay there. */
function missed(c: CanvasRenderingContext2D, size: number) {
  const m = size / 2;
  c.strokeStyle = 'rgba(255,104,86,0.95)';
  c.lineWidth = size * 0.02;
  c.setLineDash([size * 0.075, size * 0.034]);
  c.beginPath();
  c.arc(m, m, size * 0.155, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  c.lineCap = 'round';
  c.lineWidth = size * 0.0125;
  c.strokeStyle = 'rgba(255,255,255,0.72)';
  c.translate(m + size * 0.2, m + size * 0.23);
  c.rotate(-0.42);
  for (let i = 0; i < 7; i++) {
    const [across, up] = [size * (0.014 + i * 0.0225), size * (0.018 + i * 0.027)];
    const foot = size * Math.min(0.14, 0.04 + i * 0.024);
    c.beginPath();
    c.moveTo(-across, foot);
    c.lineTo(-across, 0);
    c.ellipse(0, 0, across, up, 0, Math.PI, Math.PI * 2);
    c.lineTo(across, foot - size * 0.02 * (i % 3));
    c.stroke();
  }
}

/** A key that somebody pressed yesterday. */
export function key({ design, shape }: Subject): Flaw | null {
  const { keys } = frontLayout(design);
  const stuck = keys.findIndex((k) => k.kind !== 'pill' && k.kind !== 'home');
  const chosen = keys[stuck + (keys.length > 8 ? 12 : 1)]
    ? stuck + (keys.length > 8 ? 12 : 1)
    : stuck;
  const found = keys[chosen];
  if (!found) return null;
  const at = new Vector3(found.x, found.y, shape.half + LETTER_RAISE);
  return { stuck: chosen, view: near(at, -0.8, -0.56, 2.9, 2.3), at };
}

/** A trackball that has been open to the world for a week. */
export function ball({ design, shape }: Subject): Flaw | null {
  const found = frontLayout(design).keys.find((k) => k.kind === 'ball');
  if (!found) return null;
  const { x, y, width } = found;
  const r = width / 2;
  const at = new Vector3(x, y, shape.half + r * 0.5);
  const dust = () =>
    flecks(
      {
        count: 70,
        seed: 5,
        size: [0.1, 0.5],
        place: (a, b) => {
          const [angle, far] = [a * Math.PI * 2, r * (0.5 + 0.75 * b)];
          // On the ball it lies higher than round it.
          const rise = Math.max(
            0.36,
            r * 0.62 * Math.sqrt(Math.max(0, 1 - (far / (r * 0.7)) ** 2)) + 0.12,
          );
          return {
            x: x + Math.cos(angle) * far,
            y: y + Math.sin(angle) * far,
            z: shape.half + rise,
          };
        },
      },
      5,
    );
  return {
    front: () => [new Mesh(dust(), dull('#8b7f6c'))],
    view: near(at, -0.4, -0.3, 2.6, 2.3),
    at,
  };
}
