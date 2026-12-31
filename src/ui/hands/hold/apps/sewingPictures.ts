import type { Phone } from '../machine';
import { angleOf, type Button, heightOf } from './sewing';

/** What Buttonhole looks like: bolts of cloth, buttons, a needle and a silk ribbon. Everything that does not
    move by itself is painted once, so that a picture costs next to nothing. */

const TURNS = [0, 70, 150, -60, 210];
type Weave = (c: CanvasRenderingContext2D, size: number, light: (l: number) => string) => void;

/** One repeat of each cloth, on a square. */
const weaves: Weave[] = [
  // Twill
  (c, s, light) => {
    c.strokeStyle = light(0.46);
    c.lineWidth = s / 9;
    for (let i = -4; i < 8; i++) {
      c.beginPath();
      c.moveTo((i * s) / 4, 0);
      c.lineTo((i * s) / 4 + s, s);
      c.stroke();
    }
  },
  // Gingham
  (c, s, light) => {
    c.globalAlpha = 0.5;
    c.fillStyle = light(0.56);
    c.fillRect(0, 0, s / 2, s);
    c.fillRect(0, 0, s, s / 2);
    c.globalAlpha = 1;
  },
  // Corduroy
  (c, s, light) => {
    for (let i = 0; i < 4; i++) {
      const g = c.createLinearGradient((i * s) / 4, 0, ((i + 1) * s) / 4, 0);
      g.addColorStop(0, light(0.3));
      g.addColorStop(0.5, light(0.5));
      g.addColorStop(1, light(0.3));
      c.fillStyle = g;
      c.fillRect((i * s) / 4, 0, s / 4 + 1, s);
    }
  },
  // Dotted muslin
  (c, s, light) => {
    c.fillStyle = light(0.72);
    for (const [x, y] of [
      [0.25, 0.25],
      [0.75, 0.75],
    ] as const) {
      c.beginPath();
      c.arc(x * s, y * s, s * 0.09, 0, 7);
      c.fill();
    }
  },
  // Herringbone
  (c, s, light) => {
    c.strokeStyle = light(0.5);
    c.lineWidth = s / 14;
    for (let i = -1; i < 9; i++)
      for (const side of [0, 1]) {
        c.beginPath();
        c.moveTo((side * s) / 2, (i * s) / 8 + (side ? s / 4 : 0));
        c.lineTo(((side + 1) * s) / 2, (i * s) / 8 + (side ? 0 : s / 4));
        c.stroke();
      }
  },
];

/** Every cloth as a strip a little wider than one repeat of its folds. */
export function clothsFor({ w, h, u, dress: { tone } }: Phone): HTMLCanvasElement[] {
  const broad = Math.min(w, h);
  const size = Math.max(8, Math.round(26 * u));
  return weaves.map((weave, i) => {
    const light = (l: number) => tone(l, 0.85, TURNS[i]);
    const patch = canvasOf(size, size);
    patch.fillStyle = light(0.4);
    patch.fillRect(0, 0, size, size);
    weave(patch, size, light);
    const strip = canvasOf(size * 6, broad);
    for (let x = 0; x < strip.canvas.width; x += size)
      for (let y = 0; y < broad; y += size) strip.drawImage(patch.canvas, x, y);
    // Soft folds run across it, and it is darker where the light of the lamp ends.
    const folds = strip.createLinearGradient(0, 0, strip.canvas.width, 0);
    for (const [at, dark] of [
      [0, 0.24],
      [0.22, 0.02],
      [0.45, 0.3],
      [0.7, 0.05],
      [1, 0.24],
    ] as const)
      folds.addColorStop(at, `rgba(8,4,10,${dark})`);
    strip.fillStyle = folds;
    strip.fillRect(0, 0, strip.canvas.width, broad);
    const lamp = strip.createLinearGradient(0, 0, 0, broad);
    lamp.addColorStop(0, 'rgba(0,0,0,0.34)');
    lamp.addColorStop(0.4, 'rgba(0,0,0,0)');
    lamp.addColorStop(1, 'rgba(0,0,0,0.36)');
    strip.fillStyle = lamp;
    strip.fillRect(0, 0, strip.canvas.width, broad);
    return strip.canvas;
  });
}
function canvasOf(w: number, h: number) {
  const element = document.createElement('canvas');
  [element.width, element.height] = [Math.round(w), Math.round(h)];
  return element.getContext('2d')!;
}

/** Horn, brass, mother of pearl, and two that are simply painted. */
const STUFF = [
  ['#5b3a24', '#a06b3f', '#2c1a10'],
  ['#a67a24', '#f0cf6a', '#5c4110'],
  ['#c9d3d6', '#ffffff', '#7d8c92'],
  ['#a8301f', '#ee6a4c', '#5d150c'],
  ['#1d6a72', '#4fb3ba', '#0b3438'],
] as const;
const kept = new Map<string, HTMLCanvasElement>();
function buttonPicture({ kind, holes, size, apart, hole }: Button, u: number): HTMLCanvasElement {
  // In steps, because the holes shrink a little with every button.
  const r = Math.round(size * u);
  const key = `${kind} ${holes} ${r}`;
  let picture = kept.get(key);
  if (picture) return picture;
  const c = canvasOf(r * 2 + 4, r * 2 + 4);
  const [body, light, dark] = STUFF[kind]!;
  c.translate(r + 2, r + 2);
  const disc = (radius: number, fill: string | CanvasGradient, x = 0, y = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, radius, 0, 7);
    c.fill();
  };
  disc(r, dark);
  const rim = c.createLinearGradient(-r, -r, r, r);
  rim.addColorStop(0, light);
  rim.addColorStop(0.55, body);
  rim.addColorStop(1, dark);
  disc(r * 0.96, rim);
  const dish = c.createLinearGradient(-r, -r, r, r);
  dish.addColorStop(0, dark);
  dish.addColorStop(0.5, body);
  dish.addColorStop(1, light);
  disc(r * 0.76, dish);
  disc(r * 0.71, body);
  const places =
    holes === 2
      ? [
          [0, -apart],
          [0, apart],
        ]
      : [0.25, 0.75, 1.25, 1.75].map((part) => [
          Math.cos(part * Math.PI) * apart * 1.2,
          Math.sin(part * Math.PI) * apart * 1.2,
        ]);
  for (const [x, y] of places) {
    const wide = hole * u * (holes === 4 ? 0.62 : 0.78);
    disc(wide * 1.16, light, x! * u, y! * u + wide * 0.12);
    disc(wide, 'rgba(12,8,10,0.92)', x! * u, y! * u);
  }
  picture = c.canvas;
  kept.set(key, picture);
  if (kept.size > 60) kept.delete(kept.keys().next().value!);
  return picture;
}

export function drawButton({ c, u }: Phone, b: Button, x: number, time: number) {
  const picture = buttonPicture(b, u);
  const half = picture.width / 2;
  c.save();
  if (b.state === 'missed') c.globalAlpha = 0.45;
  c.translate(x, heightOf(b, time) * u);
  c.fillStyle = 'rgba(0,0,0,0.32)';
  c.beginPath();
  c.arc(0.9 * u, 1.6 * u, half, 0, 7);
  c.fill();
  if (b.turns) c.rotate(angleOf(b, time));
  c.drawImage(picture, -half, -half);
  c.restore();
}

/** A silk ribbon through the points where the needle has been, with a light along it. */
export function drawThread(
  { c, u, dress: { dye } }: Phone,
  points: readonly (readonly [x: number, y: number])[],
) {
  if (points.length < 2) return;
  const along = (down: number) => {
    c.beginPath();
    points.forEach(([x, y], i) => {
      // The end that hangs loose sways a little behind the hand.
      const loose = Math.max(0, 1 - i / Math.max(8, points.length * 0.4));
      c.lineTo(x, y + down + Math.sin(x / (9 * u)) * loose * 3 * u);
    });
    c.stroke();
  };
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  c.lineWidth = 3.6 * u;
  c.strokeStyle = 'rgba(0,0,0,0.3)';
  along(1.3 * u);
  c.strokeStyle = dye(0);
  along(0);
  c.lineWidth = 0.9 * u;
  c.strokeStyle = dye(0.17, 0.8);
  along(-0.8 * u);
}

export function drawNeedle({ c, u }: Phone, x: number, y: number, lean: number, size = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.scale(u * size, u * size);
  c.fillStyle = '#eef2f4';
  c.beginPath();
  c.moveTo(-3, -1.1);
  c.lineTo(3, -1.3);
  c.lineTo(19, 0);
  c.lineTo(3, 1.3);
  c.lineTo(-3, 1.1);
  c.fill();
  c.fillStyle = '#8d9aa2';
  c.beginPath();
  c.moveTo(3, 0.2);
  c.lineTo(19, 0);
  c.lineTo(3, 1.3);
  c.lineTo(-3, 1.1);
  c.lineTo(-3, 0.3);
  c.fill();
  c.fillStyle = '#2a2f33';
  c.fillRect(-1.6, -0.45, 3.8, 0.9);
  c.restore();
}
