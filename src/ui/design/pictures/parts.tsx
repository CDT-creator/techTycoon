import { Ban, Lightbulb, TriangleAlert } from 'lucide-react';
import { type CSSProperties, memo, type ReactNode, useId, useLayoutEffect, useRef } from 'react';
import { sound } from '../../../audio';
import { catalog } from '../../../design/catalog';
import type {
  Chip,
  Cooling,
  Glass,
  Lens,
  Modem,
  NamedColour,
  Panel,
} from '../../../design/catalog/types';
import { newPhone } from '../../../design/defaults';
import type { Problem } from '../../../design/engineering';
import {
  bodyPath,
  boxPath,
  cameraLayout,
  cutoutPath,
  type EdgePart,
  edgeLayout,
  frameLip,
  type FrontKey,
  frontLayout,
  type LensSpot,
  platePath,
  screenBox,
  type Side,
} from '../../../design/layout';
import type {
  Cutout,
  FrontButton,
  Hex,
  PhoneDesign,
  Unlock,
  Wallpaper,
} from '../../../design/types';
import { makerMark } from '../../../three/phone/board';
import { paintWallpaper } from '../../../three/phone/screen';
import { type BodyShape, bodyShape } from '../../../three/phone/shape';
import { Button, ChipRow, Icon, onColour } from '../../kit';
import { factsOf, figuresOf } from '../figures';
import type { EditPhone } from '../panel';
import { inline } from '../words';

/**
 * Pictures for the screen, camera, details and inside menus. Drawings of this very
 * phone are SVG, read from the same layout as the 3D model. Photographs, screens
 * and heat are painted on canvases, one at a time, and kept.
 */

type Pen = CanvasRenderingContext2D;

// ---------------------------------------------------------------------------
// Painting once and keeping it
// ---------------------------------------------------------------------------

const KEPT = 160;
const kept = new Map<string, HTMLCanvasElement>();
const waiting = new Map<HTMLCanvasElement, () => void>();
let working = 0;

/** Paints for a few milliseconds a frame, so opening a long list never stutters. */
function work() {
  const until = performance.now() + 7;
  for (const [canvas, job] of waiting) {
    waiting.delete(canvas);
    job();
    if (performance.now() > until) break;
  }
  working = waiting.size ? requestAnimationFrame(work) : 0;
}

interface PaintedProps {
  /** Two pictures with the same name are the same picture. */
  name: string;
  /** Size in CSS pixels. It is painted sharper on a sharp screen. */
  width: number;
  height: number;
  paint(c: Pen, w: number, h: number): void;
  className?: string;
}

function Painted({ name, width, height, paint, className }: PaintedProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ratio = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
  const key = `${name} ${w}x${h}`;
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const show = () => {
      const picture = kept.get(key) ?? make(key, w, h, paint);
      canvas.getContext('2d')!.clearRect(0, 0, w, h);
      canvas.getContext('2d')!.drawImage(picture, 0, 0);
    };
    if (kept.has(key)) return show();
    waiting.set(canvas, show);
    working ||= requestAnimationFrame(work);
    return () => void waiting.delete(canvas);
    // `name` says everything about `paint`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, w, h]);
  return <canvas ref={ref} width={w} height={h} className={className} />;
}

function blank(w: number, h: number): Pen {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

function make(key: string, w: number, h: number, paint: PaintedProps['paint']) {
  const c = blank(w, h);
  paint(c, w, h);
  kept.set(key, c.canvas);
  if (kept.size > KEPT) kept.delete(kept.keys().next().value!);
  return c.canvas;
}

/** The same run of numbers for the same seed, so a picture never changes between visits. */
function dice(seed: number): () => number {
  let n = seed;
  return () => {
    n = (n * 16807 + 11) % 2147483647;
    return n / 2147483647;
  };
}

// ---------------------------------------------------------------------------
// What each lens sees
// ---------------------------------------------------------------------------

/** Turns a colour and a distance, 0 near to 1 far, into something to paint with. */
type Ink = (colour: string, distance: number) => string;

const shape = (c: Pen, colour: string, ...points: number[]) => {
  c.fillStyle = colour;
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.fill();
};
/** The same from path data, for shapes with many corners. */
const area = (c: Pen, colour: string, path: string, x = 0, y = 0) => {
  c.save();
  c.translate(x, y);
  c.fillStyle = colour;
  c.fill(new Path2D(path));
  c.restore();
};
const oval = (c: Pen, colour: string, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  c.fillStyle = colour;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
};
const block = (c: Pen, colour: string, x: number, y: number, w: number, h: number, r = 0) => {
  c.fillStyle = colour;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const stroke = (c: Pen, colour: string, width: number, ...points: number[]) => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.stroke();
};
const upright = (c: Pen, top: number, low: number, ...stops: [number, string][]) => {
  const g = c.createLinearGradient(0, top, 0, low);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
};

/**
 * A harbour in the evening. A normal lens sees 100 across, with 0, 0 in the middle
 * and y pointing down, so one unit is about a metre at the lighthouse. There is
 * something to find at every zoom.
 */
function paintHarbour(c: Pen, ink: Ink, plain: boolean) {
  const fill = (top: number, low: number, far: number, ...stops: [number, string][]) =>
    plain ? upright(c, top, low, ...stops) : ink(stops[0]![1], far);
  sky(c, ink, fill);
  sea(c, ink, fill);
  headland(c, ink);
  lighthouse(c, ink);
  quay(c, ink);
  bank(c, ink, fill);
}
type Fill = (
  top: number,
  low: number,
  far: number,
  ...stops: [number, string][]
) => string | CanvasGradient;

function sky(c: Pen, ink: Ink, fill: Fill) {
  c.fillStyle = fill(
    -60,
    5,
    1,
    [0, '#4f94c4'],
    [0.55, '#a5cad3'],
    [0.85, '#fbdcae'],
    [1, '#ffc88f'],
  );
  c.fillRect(-120, -90, 240, 96);
  if (typeof c.fillStyle !== 'string') {
    const glow = c.createRadialGradient(-33, -5, 1, -33, -5, 34);
    glow.addColorStop(0, 'rgba(255,240,200,0.95)');
    glow.addColorStop(0.18, 'rgba(255,214,150,0.6)');
    glow.addColorStop(1, 'rgba(255,190,120,0)');
    c.fillStyle = glow;
    c.fillRect(-120, -60, 240, 70);
    oval(c, '#fffaf0', -33, -5, 3.6);
    const cloud = 'rgba(255,246,232,0.8)';
    for (const [x, y, s] of [
      [-62, -36, 1.3],
      [-4, -29, 0.8],
      [44, -33, 1],
      [84, -56, 1.5],
      [-20, -62, 1.4],
      [30, -9, 0.5],
    ] as const)
      for (const [dx, dy, rx, ry] of [
        [0, 0, 13, 1.7],
        [-4, -1.8, 5.5, 2.3],
        [3, -2.6, 6.5, 3],
        [8, -1.2, 4, 1.7],
      ] as const)
        oval(c, cloud, x + dx * s, y + dy * s, rx * s, ry * s);
  }
  area(c, ink('#93abc0', 0.94), 'M-120 5 -104 -6 -88 0 -70 -12 -56 -3 -44 -7 -30 2');
  area(c, ink('#a9bccb', 0.96), 'M-50 5 -26 -4 -12 0 6 -8 22 -1 40 -10 70 3 80 5');
  area(c, ink('#6f93a4', 0.88), 'M-120 5 -100 -1 -78 1 -60 5');
}

function sea(c: Pen, ink: Ink, fill: Fill) {
  c.fillStyle = fill(
    4.5,
    30,
    0.8,
    [0, '#f3c99c'],
    [0.12, '#a9c6bd'],
    [0.5, '#3f929c'],
    [1, '#1f6675'],
  );
  c.fillRect(-120, 4.5, 240, 30);
  const roll = dice(7);
  if (typeof c.fillStyle !== 'string')
    for (let i = 0; i < 150; i++) {
      const y = 5 + 22 * roll() ** 1.5;
      const near = (y - 4) / 22;
      const sunny = i % 3 > 0;
      const x = sunny ? -33 + (roll() - 0.5) * (5 + near * 34) : (roll() - 0.5) * 230;
      const long = (0.5 + roll() * 2.4) * (0.5 + near * 1.6);
      oval(
        c,
        sunny ? 'rgba(255,236,196,0.75)' : 'rgba(255,255,255,0.22)',
        x,
        y,
        long,
        0.1 + near * 0.16,
      );
    }
  // A sailing boat on its way home.
  const [x, y] = [-14, 8.4];
  area(c, ink('#fff4e0', 0.7), 'M0.2 -8 0.2 -1 4 -1', x, y);
  area(c, ink('#f2c14e', 0.7), 'M-0.3 -7 -0.3 -1 -3 -1', x, y);
  area(c, ink('#9c2f2a', 0.7), 'M-3.4 -0.7 4.2 -0.7 3 0.8 -2.6 0.8', x, y);
  stroke(c, ink('#5a3d2c', 0.7), 0.16, x, y - 8.4, x, y - 0.6);
}

function headland(c: Pen, ink: Ink) {
  const far = 0.62;
  area(
    c,
    ink('#7d5f50', far),
    'M-4 15 0 11.5 3 11 5 7.6 9 6.6 12 5 30 4 48 5.2 74 3 120 5 120 26 8 22',
  );
  area(c, ink('#a07c66', far), 'M5 7.6 9 6.6 9 12 13 13 12 19 6 20 1 15.4 3 11');
  area(
    c,
    ink('#7f9f57', far),
    'M4.6 8 9 5.8 12 4.4 30 3.4 48 4.4 74 2.2 120 4 120 13 84 11 60 13.4 44 9.6 26 9.6 12 7.4',
  );
  area(
    c,
    ink('#97b567', far),
    'M9 5.8 12 4.4 30 3.4 48 4.4 74 2.2 120 4 120 6 74 4.6 48 6.4 30 5.6',
  );
  stroke(c, ink('#d9c49a', far), 0.7, 14, 5.4, 19, 6.6, 27, 6.4, 34, 8, 46, 9.4);
  cottage(c, ink, far);
}

/** The keeper's house, with the washing out. */
function cottage(c: Pen, ink: Ink, far: number) {
  block(c, ink('#e9ddc8', far), 22, -1, 10, 6);
  block(c, ink('#fff8ea', far), 22, -1, 6.8, 6);
  area(c, ink('#4c5663', far), 'M21 -0.8 23.4 -4.6 31 -4.6 33 -0.8');
  area(c, ink('#636f7e', far), 'M21 -0.8 23.4 -4.6 28.8 -4.6 28.8 -0.8');
  block(c, ink('#a4543f', far), 29.4, -6.4, 1.3, 2.6);
  block(c, ink('#c23f2c', far), 24.8, 1.8, 1.7, 3.2);
  oval(c, ink('#f2c14e', far), 26.1, 3.5, 0.13);
  for (const x of [22.8, 27.2]) {
    block(c, ink('#43738a', far), x, 1, 1.4, 1.5);
    stroke(c, ink('#fffaf0', far), 0.14, x + 0.7, 1, x + 0.7, 2.5);
    stroke(c, ink('#fffaf0', far), 0.14, x, 1.75, x + 1.4, 1.75);
  }
  stroke(c, ink('#6b5342', far), 0.18, 35, 0.6, 35, 5);
  stroke(c, ink('#6b5342', far), 0.18, 42, 1, 42, 5.6);
  stroke(c, ink('#f3ead8', far), 0.08, 35, 0.9, 38.5, 1.5, 42, 1.3);
  [
    ['#d94f3a', 36, 1.1],
    ['#f5f0e4', 37.6, 1.7],
    ['#3f7fa6', 39.4, 1],
    ['#f2c14e', 40.6, 1.2],
  ].forEach(([colour, x, tall]) =>
    block(c, ink(colour as string, far), x as number, 1.35, 1.1, 0.8 + (tall as number)),
  );
}

function lighthouse(c: Pen, ink: Ink) {
  const far = 0.58;
  const [mid, base, top] = [14.5, 5, -16];
  /** Half the width of the tower at a height. */
  const half = (y: number) => 1.75 + ((y - top) / (base - top)) * 1.05;
  const band = (from: number, to: number, light: string, dark: string) => {
    const [a, b] = [half(from), half(to)];
    shape(c, ink(dark, far), mid - a, from, mid + a, from, mid + b, to, mid - b, to);
    shape(c, ink(light, far), mid - a, from, mid + a * 0.3, from, mid + b * 0.3, to, mid - b, to);
  };
  band(top, base, '#fffaf0', '#d9cfc0');
  band(-12, -7.5, '#dd4a33', '#ad3322');
  band(-3, 1.5, '#dd4a33', '#ad3322');
  if (ink('#000000', 0) === '#000000')
    for (let y = top + 0.7; y < base; y += 0.7)
      stroke(c, 'rgba(60,40,30,0.09)', 0.05, mid - half(y), y, mid + half(y), y);
  for (const y of [-13.6, -5.2, 2.6]) {
    block(c, ink('#35525f', far), mid - 0.75, y - 0.7, 0.75, 1.3, 0.35);
    block(c, ink('#cbb79c', far), mid - 0.95, y + 0.6, 1.15, 0.2);
  }
  oval(c, ink('#e5789a', far), mid - 0.6, -4.7, 0.16);
  oval(c, ink('#f2c14e', far), mid - 0.32, -4.72, 0.14);
  // Lamp room
  block(c, ink('#2f4a55', far), mid - 1.6, -19.4, 3.2, 3.4);
  block(c, ink('#ffe9a8', far), mid - 1.4, -19.1, 2.8, 2.5);
  oval(c, ink('#fffdf2', far), mid, -17.9, 0.62, 0.85);
  for (const x of [-1.5, -0.5, 0.5, 1.5])
    stroke(c, ink('#243a43', far), 0.13, mid + x, -19.4, mid + x, -16);
  area(c, ink('#b23625', far), 'M-2 -19.4 -1.1 -20.9 1.1 -20.9 2 -19.4', mid);
  area(c, ink('#dd4a33', far), 'M-2 -19.4 -1.1 -20.9 0.3 -20.9 0.5 -19.4', mid);
  stroke(c, ink('#243a43', far), 0.16, mid, -20.9, mid, -22.6);
  area(c, ink('#f2c14e', far), 'M0 -22.6 1.2 -22.3 0 -21.9', mid);
  keeper(c, ink, far);
  // Gallery and its rail
  block(c, ink('#243a43', far), mid - 3.3, -16, 6.6, 0.42);
  for (let x = -3.2; x <= 3.21; x += 0.64)
    stroke(c, ink('#2f4a55', far), 0.08, mid + x, -17.2, mid + x, -16);
  stroke(c, ink('#2f4a55', far), 0.13, mid - 3.2, -17.2, mid + 3.2, -17.2);
  cat(c, ink, far);
}

/** The keeper has a mug of tea and has noticed you. */
function keeper(c: Pen, ink: Ink, far: number) {
  const x = 17.1;
  block(c, ink('#f0b429', far), x - 0.45, -17.7, 0.95, 1.7, 0.3);
  block(c, ink('#d69a18', far), x + 0.16, -17.7, 0.34, 1.7, 0.16);
  stroke(c, ink('#f0b429', far), 0.28, x + 0.36, -17.45, x + 0.85, -17.85, x + 0.78, -18.55);
  oval(c, ink('#e8b08c', far), x + 0.78, -18.68, 0.16);
  stroke(c, ink('#d69a18', far), 0.28, x - 0.35, -17.4, x - 0.62, -17.05, x - 0.3, -16.95);
  block(c, ink('#ffffff', far), x - 0.42, -17.24, 0.3, 0.34, 0.05);
  oval(c, ink('#e8b08c', far), x, -18.12, 0.36, 0.4);
  area(c, ink('#f7f2e8', far), 'M-0.32 -18.05 0.32 -18.05 0.18 -17.62 -0.18 -17.62', x);
  oval(c, ink('#2b2320', far), x - 0.13, -18.2, 0.045);
  oval(c, ink('#2b2320', far), x + 0.13, -18.2, 0.045);
  block(c, ink('#23394a', far), x - 0.4, -18.62, 0.8, 0.28, 0.1);
  block(c, ink('#23394a', far), x - 0.5, -18.4, 1, 0.1, 0.05);
}

function cat(c: Pen, ink: Ink, far: number) {
  const [x, y] = [12, -17.25];
  const fur = ink('#3a3130', far);
  oval(c, fur, x, y - 0.34, 0.27, 0.36);
  oval(c, fur, x - 0.05, y - 0.8, 0.22, 0.2);
  area(c, fur, 'M-0.25 -0.86 -0.22 -1.14 -0.06 -0.96', x, y);
  area(c, fur, 'M0.14 -0.86 0.11 -1.14 -0.04 -0.96', x, y);
  stroke(c, fur, 0.1, x + 0.2, y - 0.08, x + 0.5, y + 0.1, x + 0.46, y + 0.6);
  for (const d of [-0.13, 0.03]) oval(c, ink('#f2d64e', far), x + d, y - 0.83, 0.04);
}

/** The harbour wall, a fishing boat and someone walking the dog. */
function quay(c: Pen, ink: Ink) {
  const far = 0.4;
  area(c, ink('#8c7a68', far), 'M-120 18 -22 16.6 -18 18.4 -18 26 -120 28');
  area(c, ink('#c9b595', far), 'M-120 16.4 -22 15.4 -18 17.6 -120 19.4');
  for (const x of [-96, -76, -56, -36]) block(c, ink('#4d4038', far), x, 14.4, 1.6, 2.4, 0.5);
  const x = -52;
  area(c, ink('#2d6f9e', 0.5), 'M-9 11.5 9.5 10.6 7 15.4 -7.5 15.4', x);
  area(c, ink('#f3ead8', 0.5), 'M-9 11.5 9.5 10.6 9.2 11.6 -8.6 12.4', x);
  block(c, ink('#fff4e0', 0.5), x - 4.6, 6.2, 6.6, 5, 0.4);
  block(c, ink('#35525f', 0.5), x - 3.8, 7.1, 4.6, 1.7, 0.2);
  stroke(c, ink('#5a3d2c', 0.5), 0.4, x + 4.6, 11, x + 4.6, 0.4);
  stroke(c, ink('#5a3d2c', 0.5), 0.16, x + 4.6, 0.6, x + 9.4, 10.7);
}

function bank(c: Pen, ink: Ink, fill: Fill) {
  tree(c, ink);
  c.fillStyle = fill(22, 80, 0.2, [0, '#6f9a4c'], [0.4, '#4d7a3c'], [1, '#2f5530']);
  c.beginPath();
  c.moveTo(-120, 25);
  c.bezierCurveTo(-70, 21, -30, 25, 4, 29);
  c.bezierCurveTo(40, 33, 80, 24, 120, 27);
  c.lineTo(120, 90);
  c.lineTo(-120, 90);
  c.fill();
  c.fillStyle = ink('#dcc79c', 0.16);
  c.beginPath();
  c.moveTo(-26, 25.6);
  c.bezierCurveTo(-14, 34, 26, 38, 22, 90);
  c.lineTo(-26, 90);
  c.bezierCurveTo(-8, 48, -34, 38, -32, 25.2);
  c.fill();
  const roll = dice(23);
  for (let i = 0; i < 130; i++) {
    const y = 30 + 48 * roll() ** 1.3;
    const x = (roll() - 0.5) * 230;
    if (x > -34 && x < 26) continue;
    const s = 0.25 + ((y - 28) / 50) * 1.1;
    const far = 0.24 - (y - 30) / 320;
    if (i % 3 === 0)
      oval(c, ink(['#fff6e0', '#f2c14e', '#e5789a'][(i % 9) / 3]!, far), x, y, s * 0.6, s * 0.5);
    else stroke(c, ink('#8bb259', far), s * 0.18, x, y, x + s * 0.4, y - s * 1.7);
  }
  walker(c, ink);
  van(c, ink);
  kite(c, ink);
  shoes(c, ink);
}

function walker(c: Pen, ink: Ink) {
  const [x, y, far] = [-33, 41, 0.12];
  oval(c, ink('#2f5530', far), x + 4, y + 0.3, 10, 1.1);
  stroke(c, ink('#2d3550', far), 1.7, x - 0.9, y - 7.6, x - 1.7, y - 0.4);
  stroke(c, ink('#38426a', far), 1.7, x + 0.7, y - 7.6, x + 2, y - 0.4);
  area(c, ink('#c23f2c', far), 'M-2.4 -15.4 2.3 -15.4 3.1 -6.6 -3 -6.6', x, y);
  area(c, ink('#e35b41', far), 'M-2.4 -15.4 -0.2 -15.4 -0.4 -6.6 -3 -6.6', x, y);
  stroke(c, ink('#a93323', far), 1.4, x + 2.2, y - 14.4, x + 3.8, y - 11, x + 5.6, y - 9.4);
  oval(c, ink('#d99b78', far), x + 0.3, y - 18, 1.8, 2.1);
  oval(c, ink('#4a2c22', far), x - 0.4, y - 18.6, 2.1, 2);
  oval(c, ink('#4a2c22', far), x - 1.9, y - 16.6, 1, 2);
  block(c, ink('#f2c14e', far), x - 2, y - 16, 4.1, 1.3, 0.6);
  stroke(c, ink('#4d4038', far), 0.2, x + 5.6, y - 9.4, x + 10.6, y - 4.6);
  oval(c, ink('#f5ead6', far), x + 12.6, y - 3.6, 3.2, 1.6);
  oval(c, ink('#b9784a', far), x + 11.6, y - 4, 1.7, 1.2);
  oval(c, ink('#f5ead6', far), x + 15.6, y - 5.6, 1.4, 1.2);
  oval(c, ink('#b9784a', far), x + 15, y - 5.6, 0.7, 1.2, 0.3);
  oval(c, ink('#2b2320', far), x + 16.9, y - 5.5, 0.28);
  for (const d of [10.4, 11.6, 14, 15])
    stroke(c, ink('#f5ead6', far), 0.7, x + d, y - 2.6, x + d, y - 0.2);
  stroke(c, ink('#f5ead6', far), 0.6, x + 9.6, y - 4.2, x + 8.2, y - 6.2);
}

/** Everything past here is only seen by lenses wider than usual. */
function tree(c: Pen, ink: Ink) {
  const far = 0.3;
  area(
    c,
    ink('#5b4032', far),
    'M-82 30 -79 -8 -86 -24 -80 -22 -75 -8 -66 -24 -64 -22 -72 -4 -70 30',
  );
  const leaf = ['#3f6f3c', '#4f8544', '#66994b', '#7dae55'];
  const roll = dice(5);
  for (let i = 0; i < 70; i++) {
    const a = roll() * Math.PI * 2;
    const r = roll() ** 0.6;
    const [x, y] = [-78 + Math.cos(a) * r * 27, -36 + Math.sin(a) * r * 21];
    const lit = Math.min(3, Math.floor((1 - (y + 57) / 44) * 2.4 + roll() * 1.6));
    oval(c, ink(leaf[Math.max(0, lit)]!, far), x, y, 5 + roll() * 3.4, 4 + roll() * 2.6);
  }
}
function van(c: Pen, ink: Ink) {
  const [x, y, far] = [58, 17, 0.24];
  oval(c, ink('#2f5530', far), x + 17, y + 21, 20, 1.8);
  block(c, ink('#f6b9c4', far), x, y, 34, 18, 2.5);
  block(c, ink('#fff4e0', far), x, y + 9, 34, 9, 1.6);
  block(c, ink('#4d8496', far), x + 27, y + 2.5, 6, 6, 1);
  block(c, ink('#5b4032', far), x + 6, y + 2.6, 15, 6.2, 0.6);
  for (let i = 0; i < 8; i++)
    shape(
      c,
      ink(i % 2 ? '#fff4e0' : '#dd4a33', far),
      x + 5 + i * 2.1,
      y + 1,
      x + 7.1 + i * 2.1,
      y + 1,
      x + 7.1 + i * 2.1,
      y + 3.4,
      x + 5 + i * 2.1,
      y + 3.4,
    );
  for (const d of [7, 27]) {
    oval(c, ink('#2b2a2e', far), x + d, y + 18.4, 3.2);
    oval(c, ink('#c9c5bd', far), x + d, y + 18.4, 1.5);
  }
  area(c, ink('#d69a52', far), 'M11 -5.6 17 -5.6 14 0.4', x, y);
  oval(c, ink('#fff4e0', far), x + 14, y - 7, 3.6, 3);
  oval(c, ink('#f6b9c4', far), x + 14, y - 9.8, 2.6, 2.4);
  oval(c, ink('#c23f2c', far), x + 14, y - 12.2, 0.8);
}
function kite(c: Pen, ink: Ink) {
  const [x, y, far] = [62, -44, 0.45];
  stroke(c, ink('#f3ead8', far), 0.16, x, y + 8, x + 3, y + 30, x + 12, y + 74);
  area(c, ink('#dd4a33', far), 'M0 -8 6 0 0 8 -6 0', x, y);
  area(c, ink('#f2c14e', far), 'M0 -8 6 0 0 0', x, y);
  area(c, ink('#2d6f9e', far), 'M0 8 -6 0 0 0', x, y);
}
/** The widest lens always catches your own feet. */
function shoes(c: Pen, ink: Ink) {
  for (const [x, lean] of [
    [-13, -0.12],
    [9, 0.12],
  ] as const) {
    c.save();
    c.translate(x, 66);
    c.rotate(lean);
    block(c, ink('#f7f3ea', 0), -7, -9, 14, 34, 7);
    block(c, ink('#2f7f8c', 0), -5.8, -2.5, 11.6, 30, 5);
    for (const y of [2, 6, 10]) stroke(c, ink('#ffffff', 0), 1.1, -3.6, y, 3.6, y + 0.6);
    c.restore();
  }
}

/** A daisy with a visitor, from 4 cm away. 100 across is about 30 mm. */
function paintDaisy(c: Pen) {
  c.fillStyle = upright(c, -40, 40, [0, '#8fb35c'], [1, '#33602f']);
  c.fillRect(-60, -50, 120, 100);
  for (const [x, y, r] of [
    [-44, -26, 13],
    [40, -30, 17],
    [46, 22, 12],
    [-36, 30, 16],
  ] as const)
    oval(c, 'rgba(214,232,150,0.28)', x, y, r);
  area(c, '#4b7f3a', 'M6 4 16 50 24 50 12 2');
  for (const back of [true, false])
    for (let i = 0; i < 13; i++) {
      const a = ((i + (back ? 0.5 : 0)) / 13) * Math.PI * 2;
      c.save();
      c.rotate(a);
      oval(c, back ? '#d5d8dd' : '#f3f1ec', 0, -23, 5.1, 14);
      oval(c, back ? '#e2e3e6' : '#ffffff', -1, -23, 3.2, 13);
      stroke(c, 'rgba(120,130,150,0.25)', 0.35, 0.8, -12, 1.2, -33);
      c.restore();
    }
  oval(c, '#c98512', 0, 1, 11.5);
  oval(c, '#f2b62a', 0, 0, 11);
  const roll = dice(11);
  for (let i = 0; i < 230; i++) {
    const [a, r] = [i * 2.39996, 10.4 * Math.sqrt(i / 230)];
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    oval(c, '#b9730c', x + 0.15, y + 0.2, 0.42);
    oval(c, roll() > 0.4 ? '#ffd45a' : '#f7c238', x, y, 0.38);
  }
  c.save();
  c.translate(13, -10);
  c.rotate(0.5);
  oval(c, 'rgba(60,60,80,0.25)', 1, 1.6, 7.4, 5.6);
  for (const x of [-3.4, 0, 3.4])
    for (const s of [-1, 1]) stroke(c, '#1d1a1c', 0.5, x, s * 4, x + 0.5, s * 6.6, x + 1.6, s * 7);
  oval(c, '#1d1a1c', -6.4, 0, 2.7, 3);
  oval(c, '#ffffff', -7.4, -1.6, 0.6, 0.8);
  oval(c, '#ffffff', -7.4, 1.6, 0.6, 0.8);
  oval(c, '#a81f1a', 0, 0, 6.6, 5.4);
  oval(c, '#e23a2c', -0.5, -0.8, 5.9, 4.4);
  stroke(c, '#1d1a1c', 0.45, -6, 0, 6.4, 0);
  for (const [x, y] of [
    [-2.6, -2.4],
    [2, -2.9],
    [-2.6, 2.4],
    [2, 2.9],
    [4.4, -0.9],
  ] as const)
    oval(c, '#1d1a1c', x, y, 1.05);
  oval(c, 'rgba(255,255,255,0.65)', -2, -3, 1.7, 0.6, -0.2);
  c.restore();
}

/** Pollen on a thread, at thirty times life size. */
function paintPollen(c: Pen) {
  c.fillStyle = upright(c, -40, 40, [0, '#5d3a5e'], [1, '#2b1b38']);
  c.fillRect(-60, -50, 120, 100);
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 26; i++) {
      const x = -58 + i * 4.8;
      const y = 26 - k * 20 + Math.sin(i * 0.5 + k) * 3;
      c.save();
      c.translate(x, y);
      c.rotate(-0.72);
      block(c, ['#7d4b86', '#93589c', '#6d3f78'][k]!, -2.2, -7, 4.4, 14, 2.2);
      block(c, 'rgba(255,220,250,0.28)', -1.6, -6, 1.1, 12, 0.5);
      c.restore();
    }
  const roll = dice(3);
  for (const [x, y, r] of [
    [-18, 2, 15],
    [16, -13, 12],
    [21, 17, 9.5],
    [-38, -22, 8],
    [44, 3, 7],
  ] as const) {
    oval(c, 'rgba(20,8,30,0.4)', x + 2, y + 3, r * 1.08);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      shape(
        c,
        '#e0a02a',
        x + dx * r * 1.17,
        y + dy * r * 1.17,
        x + dx * r * 0.97 - dy * r * 0.09,
        y + dy * r * 0.97 + dx * r * 0.09,
        x + dx * r * 0.97 + dy * r * 0.09,
        y + dy * r * 0.97 - dx * r * 0.09,
      );
    }
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffe58a');
    g.addColorStop(0.6, '#f2b62a');
    g.addColorStop(1, '#b06f10');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 26; i++) {
      const [a, d] = [roll() * 6.3, Math.sqrt(roll()) * r * 0.86];
      oval(
        c,
        'rgba(150,90,10,0.5)',
        x + Math.cos(a) * d + 0.3,
        y + Math.sin(a) * d + 0.3,
        r * 0.055,
      );
      oval(c, 'rgba(255,240,170,0.9)', x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.05);
    }
  }
}

/** Near is warm and far is cool, as in the maps a depth sensor makes. */
function heatOf(distance: number): string {
  const stops = [
    [255, 226, 110],
    [250, 140, 60],
    [214, 58, 92],
    [122, 40, 140],
    [40, 30, 100],
  ];
  const at = Math.min(0.9999, Math.max(0, distance)) * (stops.length - 1);
  const [a, b] = [stops[Math.floor(at)]!, stops[Math.floor(at) + 1]!];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * (at % 1))).join()})`;
}

/** Width of the picture in scene units, and its middle. Long lenses find the lighthouse. */
export function framing(zoom: number): { width: number; x: number; y: number } {
  const reach = Math.min(1, Math.max(0, Math.log10(zoom)) / 0.65);
  return { width: 100 / zoom, x: 14.6 * Math.min(1, reach * 1.6), y: -17.1 * reach };
}

/** Pixels across a picture that hold real detail, out of 350. */
export const detailOf = (quality: number) => Math.round(38 + 312 * (quality / 100) ** 0.7);

/** What a sensor does to a scene: too few pixels, burnt skies, weak colour and grain. */
function develop(c: Pen, quality: number, night: boolean, grey: boolean) {
  const { width: w, height: h } = c.canvas;
  const picture = c.getImageData(0, 0, w, h);
  const { data } = picture;
  const poor = 1 - quality / 100;
  const roll = dice(97);
  const grain = night ? 3 + 58 * poor ** 1.6 : 1 + 17 * poor ** 2;
  const colour = grey ? 0 : night ? 1 - poor * 0.55 : 1.04 - poor * 0.4;
  const gain = night ? 1.5 - poor * 0.95 : 1.02 + poor * 0.1;
  const lift = poor * 9;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
    const l = r * 0.3 + g * 0.59 + b * 0.11;
    const speck = (roll() + roll() - 1) * grain;
    for (let k = 0; k < 3; k++) {
      const v = l + (data[i + k]! - l) * colour;
      // Colour grain is what makes a cheap sensor look cheap.
      const own = grey ? 0 : (roll() - 0.5) * grain * 0.9;
      data[i + k] = (grey ? (v - 128) * 1.22 + 122 : v) * gain + lift + speck + own;
    }
  }
  c.putImageData(picture, 0, 0);
}

/** Dusk falls: everything goes blue and the lamps come on. */
function nightfall(c: Pen, zoom: number) {
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = upright(c, -60, 60, [0, '#1a2450'], [0.55, '#3b4a7c'], [1, '#232c50']);
  c.fillRect(-120, -90, 240, 180);
  c.globalCompositeOperation = 'lighter';
  const lamp = (x: number, y: number, r: number, colour: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (const [dx, dy] of [
    [-104, -8],
    [106, 12],
  ] as const) {
    const g = c.createLinearGradient(14.5, -18, 14.5 + dx, -18 + dy);
    g.addColorStop(0, `rgba(255,232,170,${zoom > 2 ? 0.4 : 0.7})`);
    g.addColorStop(1, 'rgba(255,232,170,0)');
    shape(c, '#000', 14.5, -18.3, 14.5 + dx, -18 + dy - 9, 14.5 + dx, -18 + dy + 9, 14.5, -17.4);
    c.fillStyle = g;
    c.fill();
  }
  // A long lens exposes for the lamp, so the glare shrinks as it gets closer.
  lamp(14.5, -17.9, 11 / Math.sqrt(zoom), `rgba(255,226,150,${zoom > 2 ? 0.55 : 0.95})`);
  oval(c, '#ffe9b0', 14.5, -17.9, zoom > 2 ? 0.7 : 1.3, zoom > 2 ? 0.9 : 1.2);
  for (const [x, y] of [
    [23.5, 1.7],
    [27.9, 1.7],
  ] as const) {
    block(c, '#c98a30', x - 0.7, y - 0.7, 1.4, 1.5);
    lamp(x, y, 4, 'rgba(255,180,80,0.6)');
  }
  block(c, '#8a6020', -55.8, 7.1, 4.6, 1.7, 0.2);
  lamp(-53, 8, 9, 'rgba(255,180,90,0.5)');
  block(c, '#a8702c', 64, 19.6, 15, 6.2);
  lamp(71, 23, 22, 'rgba(255,170,90,0.5)');
  const roll = dice(31);
  for (let i = 0; i < 70; i++)
    oval(
      c,
      'rgba(235,240,255,0.8)',
      (roll() - 0.5) * 230,
      -78 + roll() * 62,
      (0.12 + roll() * 0.2) / zoom ** 0.7,
    );
  c.globalCompositeOperation = 'source-over';
}

function photographWith(c: Pen, w: number, h: number, lens: Seen, night: boolean) {
  const { type, quality } = lens;
  const across = type === 'depth' ? 16 + quality * 2.4 : (detailOf(quality) * w) / 350;
  const small = blank(across, (across * h) / w);
  const close = type === 'macro';
  const { width, x, y } = framing(close || type === 'depth' ? 1 : lens.zoom);
  const scale = small.canvas.width / width;
  small.translate(small.canvas.width / 2, small.canvas.height / 2);
  small.scale(scale, scale);
  if (close) (quality > 30 ? paintPollen : paintDaisy)(small);
  else {
    small.translate(-x, -y);
    if (type === 'depth') paintHarbour(small, (_, far) => heatOf(far), false);
    else paintHarbour(small, (colour) => colour, true);
  }
  if (night && type !== 'depth') nightfall(small, close ? 1 : lens.zoom);
  small.setTransform(1, 0, 0, 1, 0, 0);
  if (type !== 'depth') develop(small, quality, night, type === 'mono');
  c.imageSmoothingQuality = 'high';
  c.drawImage(small.canvas, 0, 0, w, h);
  if (type === 'depth') {
    // The points it measured.
    c.fillStyle = 'rgba(255,255,255,0.5)';
    const step = w / Math.min(44, across);
    for (let px = step / 2; px < w; px += step)
      for (let py = step / 2; py < h; py += step) c.fillRect(px, py, w / 260, w / 260);
  } else {
    // Cheap glass is darker and softer in the corners, wide glass most of all.
    const fade = c.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.68);
    fade.addColorStop(0, 'rgba(8,8,20,0)');
    fade.addColorStop(
      1,
      `rgba(8,8,20,${(0.06 + (1 - quality / 100) * (type === 'ultrawide' ? 0.5 : 0.3)).toFixed(2)})`,
    );
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h);
  }
}

type Seen = Pick<Lens, 'id' | 'type' | 'quality' | 'zoom'>;

/** The picture this lens would take from the same spot. */
export const SamplePicture = memo(function SamplePicture({
  lens,
  night = false,
  width = 174,
}: {
  lens: Seen;
  night?: boolean;
  width?: number;
}) {
  return (
    <Painted
      name={`sample ${lens.id} ${night}`}
      width={width}
      height={Math.round(width * 0.75)}
      paint={(c, w, h) => photographWith(c, w, h, lens, night)}
    />
  );
});

interface Friend {
  skin: string;
  shade: string;
  hair: string;
  top: string;
  long: boolean;
}
const FRIENDS: Friend[] = [
  { skin: '#e2a37e', shade: '#c98562', hair: '#4a2c22', top: '#c23f2c', long: true },
  { skin: '#8d5a3c', shade: '#74452b', hair: '#1f1a1c', top: '#f2c14e', long: false },
  { skin: '#f0c3a2', shade: '#d9a37f', hair: '#c4702f', top: '#2f7f8c', long: false },
];

/** Someone at arm's length, with the harbour behind. 20 units is the height of a head. */
function paintFriend(c: Pen, { skin, shade, hair, top, long }: Friend) {
  if (long) block(c, hair, -13.5, -10, 27, 36, 11);
  block(c, top, -25, 26, 50, 50, 14);
  area(c, 'rgba(255,255,255,0.14)', 'M-25 40 -14 27 -6 28 -18 76 -25 76');
  block(c, shade, -5, 14, 10, 15, 4);
  area(c, skin, 'M-5 24 5 24 0 31');
  oval(c, skin, -11.6, 3, 2.2, 3);
  oval(c, skin, 11.6, 3, 2.2, 3);
  oval(c, skin, 0, 2, 11.6, 14.4);
  c.save();
  c.beginPath();
  c.ellipse(0, 2, 11.6, 14.4, 0, 0, Math.PI * 2);
  c.clip();
  area(c, shade, 'M6 -14 14 -14 14 20 2 20 8 8');
  c.restore();
  // Hair, brows, eyes, nose and a grin
  c.fillStyle = hair;
  c.beginPath();
  c.moveTo(-12.6, 1);
  c.bezierCurveTo(-15, -20, 15, -22, 12.8, 1);
  c.bezierCurveTo(11, -6, 8, -8, 3, -8.6);
  c.bezierCurveTo(-3, -7.6, -10, -8, -12.6, 1);
  c.fill();
  stroke(c, 'rgba(255,255,255,0.18)', 0.8, -7, -13, -1, -15, 5, -14);
  for (const s of [-1, 1]) {
    stroke(c, hair, 1, s * 7, -3.2, s * 4.6, -4, s * 2.8, -3.4);
    oval(c, '#ffffff', s * 4.8, 0.6, 2.1, 1.5);
    oval(c, '#33241f', s * 4.6, 0.6, 1.2);
    oval(c, '#ffffff', s * 4.6 - 0.4, 0.1, 0.36);
    oval(c, 'rgba(214,80,60,0.22)', s * 6.6, 5.2, 2.6, 1.7);
  }
  stroke(c, shade, 0.8, 0.4, 1.6, 1.5, 5, -0.3, 5.4);
  c.fillStyle = '#7c2a24';
  c.beginPath();
  c.moveTo(-4.8, 8.2);
  c.quadraticCurveTo(0, 14.6, 4.8, 8.2);
  c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(-4.3, 8.4);
  c.quadraticCurveTo(0, 11, 4.3, 8.4);
  c.fill();
}

/** Front cameras that fit a whole group in. */
const WIDE_SELFIES = ['selfie5', 'selfie18'];

function paintSelfie(
  c: Pen,
  w: number,
  h: number,
  { id, quality }: { id: string; quality: number },
) {
  const across = (detailOf(quality) * w) / 350;
  const small = blank(across, (across * h) / w);
  const group = WIDE_SELFIES.includes(id);
  small.translate(small.canvas.width / 2, small.canvas.height / 2);
  small.scale(small.canvas.width / 100, small.canvas.width / 100);
  small.save();
  small.translate(6, -8);
  paintHarbour(small, (colour) => colour, true);
  small.restore();
  const spots: [number, number, number, number][] = group
    ? [
        [-27, 12, 0.72, 1],
        [27, 9, 0.74, 2],
        [0, 6, 0.86, 0],
      ]
    : [[0, 2, 1.12, 0]];
  for (const [x, y, size, who] of spots) {
    small.save();
    small.translate(x, y);
    small.scale(size, size);
    paintFriend(small, FRIENDS[who]!);
    small.restore();
  }
  small.setTransform(1, 0, 0, 1, 0, 0);
  develop(small, quality, false, false);
  c.imageSmoothingQuality = 'high';
  c.drawImage(small.canvas, 0, 0, w, h);
}

/** You, as the front camera sees you. */
export const SelfiePicture = memo(function SelfiePicture({
  id,
  quality,
  width = 174,
}: {
  id: string;
  quality: number;
  width?: number;
}) {
  const height = Math.round(width * 0.75);
  if (!quality)
    return (
      <svg viewBox="-50 -37.5 100 75" className="parts-line">
        <path
          d="M-25 50C-25 30-18 24-6 22V16C-16 10-14-14 0-14S16 10 6 16V22C18 24 25 30 25 50"
          strokeDasharray="3 3.4"
        />
      </svg>
    );
  return (
    <Painted
      name={`selfie ${id}`}
      width={width}
      height={height}
      paint={(c, w, h) => paintSelfie(c, w, h, { id, quality })}
    />
  );
});

// ---------------------------------------------------------------------------
// This phone, drawn from its own layout
// ---------------------------------------------------------------------------

/**
 * Only the sections a drawing needs are passed in, so changing the wallpaper never
 * redraws the cameras. The layout wants a whole design; this fills in the rest.
 */
type Parts<K extends keyof PhoneDesign> = Pick<PhoneDesign, K>;
const REST = newPhone({ id: 'picture', createdAt: 0, updatedAt: 0 });
const whole = (parts: Partial<PhoneDesign>): PhoneDesign => ({ ...REST, ...parts });

/** Coatings of each kind of lens, as on the 3D model: middle, rim and the glint. */
const COATS: Record<Lens['type'], [string, string, string, glass: number]> = {
  wide: ['#6a5a94', '#2c4f86', '#d08a48', 0.7],
  ultrawide: ['#3d7cac', '#54438c', '#c062b4', 0.74],
  tele: ['#3f8464', '#4c3866', '#58a8c0', 0.62],
  periscope: ['#6c7a90', '#333f5a', '#d0a468', 0.66],
  macro: ['#ac7448', '#46387a', '#50909f', 0.52],
  mono: ['#7c8494', '#3c4250', '#b4bac6', 0.68],
  depth: ['#7c343e', '#3a2848', '#8c3c46', 0.54],
};

function Eye({
  x = 0,
  y = 0,
  r,
  type,
  ring,
}: {
  x?: number;
  y?: number;
  r: number;
  type: Lens['type'];
  ring: Hex;
}) {
  const id = useId();
  const [middle, rim, glint, glass] = COATS[type];
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={middle} />
          <stop offset="0.75" stopColor={rim} />
          <stop offset="1" stopColor="#0d0e14" />
        </radialGradient>
        <linearGradient id={`${id}m`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <circle r="1" fill={ring} />
      <circle r="1" fill={`url(#${id}m)`} />
      <circle r="0.88" fill="#0b0b0d" />
      <circle r="0.8" fill="none" stroke="#4a4c55" strokeWidth="0.02" />
      {type === 'periscope' ? (
        <>
          <rect
            x={-glass}
            y={-glass}
            width={glass * 2}
            height={glass * 2}
            rx="0.16"
            fill="#17181d"
          />
          <rect
            x={-glass + 0.12}
            y={-glass + 0.12}
            width={glass * 2 - 0.24}
            height={glass * 2 - 0.24}
            rx="0.08"
            fill={`url(#${id}g)`}
          />
          <path
            d={`M${-glass + 0.12} ${glass - 0.12}L${glass - 0.12} ${-glass + 0.12}V${glass - 0.12}Z`}
            fill="#000"
            opacity="0.35"
          />
        </>
      ) : (
        <>
          <circle r={glass} fill={`url(#${id}g)`} />
          <circle
            r={glass * 0.68}
            fill="none"
            stroke="#000"
            strokeOpacity="0.4"
            strokeWidth="0.05"
          />
          <circle r={glass * 0.34} fill="#050507" />
        </>
      )}
      <ellipse
        cx="-0.26"
        cy="-0.3"
        rx="0.2"
        ry="0.11"
        transform="rotate(-42 -0.26 -0.3)"
        fill="#fff"
        opacity="0.62"
      />
      <circle cx="0.25" cy="0.27" r="0.07" fill={glint} opacity="0.95" />
    </g>
  );
}

/** One lens on its own. `ring` is its size compared with the largest that could be there. */
export const LensPicture = memo(function LensPicture({
  type,
  size,
  ring,
}: {
  type: Lens['type'];
  size: number;
  ring: Hex;
}) {
  return (
    <svg viewBox="-1.42 -1.42 2.84 2.84" aria-hidden>
      <Eye r={size} type={type} ring={ring} />
    </svg>
  );
});

function Flash({ x, y, r, two }: { x: number; y: number; r: number; two: boolean }) {
  return (
    <g>
      <circle cx={x} cy={-y} r={r} fill="#fff6da" stroke="#00000040" strokeWidth="0.3" />
      {two && (
        <path
          d={`M${x} ${-y - r * 0.8}A${r * 0.8} ${r * 0.8} 0 0 1 ${x} ${-y + r * 0.8}Z`}
          fill="#ffcf7a"
        />
      )}
    </g>
  );
}

interface BackProps extends Parts<'body' | 'back' | 'camera'> {
  unlock?: Unlock;
  /** Shape of the picture, width over height. */
  aspect?: number;
  /** `close` fills the picture with the camera, `corner` shows it in its corner, `top` the whole top. */
  view?: 'close' | 'corner' | 'top';
  /** Lens to point out. */
  chosen?: number;
  /** Show the camera as it would be with one of these instead. */
  arrangement?: PhoneDesign['camera']['arrangement'];
  housing?: PhoneDesign['camera']['housing'];
  place?: PhoneDesign['camera']['place'];
  flash?: PhoneDesign['camera']['flash'];
}

/** The height of the bump cannot be seen from behind, so dragging it redraws nothing. */
function sameBack({ camera: a, ...p }: BackProps, { camera: b, ...q }: BackProps): boolean {
  const same = <T extends object>(x: T, y: T) =>
    (Object.keys({ ...x, ...y }) as (keyof T)[]).every((k) => k === 'bump' || x[k] === y[k]);
  return same(a, b) && same(p, q);
}

/** The back of this phone near the camera, or the top part of it. */
export const BackPicture = memo(function BackPicture({
  body,
  back,
  aspect = 1.15,
  view = 'corner',
  chosen,
  unlock = 'pin',
  ...p
}: BackProps) {
  const id = useId();
  const { arrangement, housing, place, flash } = p.camera;
  const camera = {
    ...p.camera,
    arrangement: p.arrangement ?? arrangement,
    housing: p.housing ?? housing,
    place: p.place ?? place,
    flash: p.flash ?? flash,
  };
  const design = whole({ body, back, camera, inside: { ...REST.inside, unlock } });
  const layout = cameraLayout(design);
  const { bounds: b } = layout;
  const top = body.height / 2;
  const low = layout.reader ? layout.reader.y - layout.reader.r : b.y - b.height / 2;
  let [x, y, h] = [0, 0, 0];
  if (view === 'close') {
    h = Math.max(b.height + 5, (b.width + 5) / aspect, 24);
    x = b.x - (h * aspect) / 2;
    y = -b.y - h / 2;
  } else {
    // Along the edge the camera is nearest to, so it is as large as it can be.
    const side =
      view === 'top' ? 0 : camera.place === 'left' ? -1 : camera.place === 'right' ? 1 : 0;
    const reach = side ? body.width / 2 + side * b.x + b.width / 2 : 0;
    const across = view === 'top' ? body.width + 8 : Math.max(body.width * 0.68, reach + 6);
    h = Math.max(across / aspect, top - low + 9);
    const w = h * aspect;
    x = side < 0 ? -body.width / 2 - 4 : side > 0 ? body.width / 2 + 4 - w : -w / 2;
    if (w > body.width + 8) x = -w / 2;
    y = -top - 3;
  }
  const w = h * aspect;
  const spot = chosen === undefined ? undefined : layout.lenses[chosen];
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMin slice" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#000" stopOpacity="0.14" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <path d={bodyPath(design)} fill={back.colour} />
        <path d={bodyPath(design)} fill={`url(#${id})`} stroke="#00000038" strokeWidth="0.5" />
        {layout.plates.map((p, i) => (
          <g key={i}>
            <path d={platePath({ ...p, y: p.y - 0.5 })} fill="#000" opacity="0.2" />
            <path d={platePath(p)} fill={camera.colour} />
            <path d={platePath(p)} fill={`url(#${id})`} stroke="#ffffff50" strokeWidth="0.35" />
          </g>
        ))}
        {layout.window && (
          <path d={boxPath(layout.window)} fill="#101114" stroke={camera.ring} strokeWidth="0.5" />
        )}
        {layout.ringLight && (
          <circle
            cx={layout.ringLight.x}
            cy={-layout.ringLight.y}
            r={(layout.ringLight.inner + layout.ringLight.outer) / 2}
            fill="none"
            stroke="#fff2c8"
            strokeWidth={layout.ringLight.outer - layout.ringLight.inner}
          />
        )}
        {layout.lenses.map((l, i) => (
          <Eye key={i} x={l.x} y={-l.y} r={l.r} type={l.type} ring={camera.ring} />
        ))}
        {layout.flash && <Flash {...layout.flash} two={camera.flash === 'dual'} />}
        {layout.microphone && (
          <circle cx={layout.microphone.x} cy={-layout.microphone.y} r="0.5" fill="#050507" />
        )}
        {layout.reader && (
          <g transform={`translate(${layout.reader.x} ${-layout.reader.y})`}>
            <circle r={layout.reader.r} fill="#00000038" stroke="#ffffff80" strokeWidth="0.6" />
            <Finger x={0} y={0} size={layout.reader.r / 6} />
          </g>
        )}
        {spot && <Halo {...spot} />}
      </g>
    </svg>
  );
}, sameBack);

function Halo({ x, y, r }: LensSpot) {
  return (
    <g fill="none">
      <circle cx={x} cy={-y} r={r + 0.9} stroke="#17181a" strokeWidth="2.2" />
      <circle cx={x} cy={-y} r={r + 0.9} stroke="#fff" strokeWidth="1.1" />
    </g>
  );
}

interface DepthProps {
  thickness: number;
  bump: number;
  /** Depth taken by the glass and the screen in front of the lenses. */
  front: number;
  lenses: Pick<Lens, 'type' | 'depth' | 'ring'>[];
}

/** The phone cut open from the side, to scale: how deep each lens goes and what sticks out. */
export const DepthPicture = memo(function DepthPicture({
  thickness,
  bump,
  front,
  lenses,
}: DepthProps) {
  const widths = lenses.map((l) => (l.type === 'periscope' ? 21 : 11.5) * l.ring);
  const gap = 3;
  const across = Math.max(58, widths.reduce((a, b) => a + b + gap, 0) + 12);
  const deepest = Math.max(thickness + bump, ...lenses.map((l) => front + l.depth));
  const roof = thickness + bump;
  // Heights count from the front glass, which lies at the bottom.
  const y = (up: number) => deepest - up;
  let at = (across - widths.reduce((a, b) => a + b + gap, -gap)) / 2;
  return (
    <svg className="parts-depth" viewBox={`-1 -1.4 ${across + 2} ${deepest + 2.6}`} aria-hidden>
      {bump > 0 && (
        <path
          className="parts-solid"
          d={`M4 ${y(thickness)}L5.2 ${y(roof)}H${across - 5.2}L${across - 4} ${y(thickness)}Z`}
        />
      )}
      <rect
        className="parts-solid"
        x="0"
        y={y(thickness)}
        width={across}
        height={thickness}
        rx="1.6"
      />
      <rect
        className="parts-hollow"
        x="1.2"
        y={y(thickness - 0.8)}
        width={across - 2.4}
        height={thickness - 0.8 - front}
        rx="0.6"
      />
      <rect
        x="0.6"
        y={y(front)}
        width={across - 1.2}
        height={front - 0.3}
        rx="0.7"
        fill="#17181c"
      />
      {lenses.map((l, i) => {
        const [x, w] = [at, widths[i]!];
        at += w + gap;
        const top = front + l.depth;
        const over = Math.max(0, top - roof);
        return (
          <g key={i}>
            <rect x={x} y={y(top)} width={w} height={l.depth} rx="0.5" fill="#34363d" />
            <rect
              x={x + w * 0.1}
              y={y(top) + 0.5}
              width={w * 0.8}
              height={l.depth * 0.22}
              rx="0.3"
              fill={COATS[l.type][0]}
            />
            <rect
              x={x + w * 0.2}
              y={y(top) + l.depth * 0.42}
              width={w * 0.6}
              height={l.depth * 0.14}
              rx="0.3"
              fill={COATS[l.type][1]}
            />
            <rect
              x={x + w * 0.12}
              y={y(front + 0.9)}
              width={w * 0.76}
              height="0.6"
              fill="#8fd0a8"
            />
            {over > 0.05 && (
              <rect
                className="parts-over"
                x={x - 0.4}
                y={y(top) - 0.4}
                width={w + 0.8}
                height={over + 0.4}
                rx="0.5"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
});

// ---------------------------------------------------------------- the front

const LIT = 'rgba(255,255,255,0.92)';
const papers = new Map<string, string>();
/** A small copy of the wallpaper that a drawing can use. */
function paperUrl(wallpaper: Wallpaper, colour: Hex): string {
  const key = wallpaper + colour;
  let url = papers.get(key);
  if (!url) {
    const c = blank(150, 320);
    paintWallpaper(c, 150, 320, wallpaper, colour);
    papers.set(key, (url = c.canvas.toDataURL('image/jpeg', 0.86)));
    if (papers.size > 12) papers.delete(papers.keys().next().value!);
  }
  return url;
}

interface FrontProps extends Parts<'body' | 'display' | 'front'> {
  frame: Hex;
  unlock?: Unlock;
  crop?: 'top' | 'bottom' | 'whole';
  aspect?: number;
  /** Show the front as it would be with one of these instead. */
  cutout?: Cutout;
  button?: FrontButton;
  bezelBottom?: number;
  /** Something to point out: the diagonal, a keypad, a finger or a face. */
  mark?: 'diagonal' | 'code' | 'finger' | 'face' | 'both';
}

/** The front of this phone, or its upper or lower end. */
export const FrontPicture = memo(function FrontPicture({
  body,
  front,
  frame,
  crop = 'top',
  aspect = 1.15,
  unlock = 'pin',
  mark,
  ...p
}: FrontProps) {
  const id = useId();
  const display = {
    ...p.display,
    cutout: p.cutout ?? p.display.cutout,
    bezelBottom: p.bezelBottom ?? p.display.bezelBottom,
  };
  const design = whole({
    body,
    display,
    front: { ...front, button: p.button ?? front.button },
    inside: { ...REST.inside, unlock },
  });
  const layout = frontLayout(design);
  const { screen, cutout } = layout;
  const lip = frameLip(design);
  const { width, height, radius } = body;
  const pane = {
    x: 0,
    y: 0,
    width: width - 2 * lip,
    height: height - 2 * lip,
    radius: Math.max(0, radius - lip),
  };
  const w = crop === 'whole' ? width + 6 : width + 8;
  const h = crop === 'whole' ? height + 6 : w / aspect;
  const y = crop === 'bottom' ? height / 2 + 3 - h : -height / 2 - 3;
  const ink = onColour(front.colour);
  return (
    <svg
      viewBox={`${-w / 2} ${y} ${w} ${h}`}
      preserveAspectRatio={
        crop === 'whole' ? 'xMidYMid' : crop === 'top' ? 'xMidYMin slice' : 'xMidYMax slice'
      }
      aria-hidden
    >
      <defs>
        <clipPath id={id}>
          <path d={boxPath(screen)} />
        </clipPath>
      </defs>
      <path d={bodyPath(design)} fill={frame} stroke="#00000030" strokeWidth="0.4" />
      <path d={boxPath(pane)} fill={front.colour} />
      <g clipPath={`url(#${id})`}>
        <image
          href={paperUrl(display.wallpaper, display.wallpaperColour)}
          x={screen.x - screen.width / 2}
          y={-screen.y - screen.height / 2}
          width={screen.width}
          height={screen.height}
          preserveAspectRatio="xMidYMid slice"
        />
        {crop !== 'bottom' && <StatusBar screen={screen} cutout={cutout} kind={display.cutout} />}
        <path d={cutoutPath(design)} fill="#050507" />
      </g>
      {layout.earpiece && (
        <path
          d={boxPath(layout.earpiece)}
          fill="#26272c"
          stroke={ink}
          strokeOpacity="0.25"
          strokeWidth="0.2"
        />
      )}
      {layout.sensors.map((s, i) => (
        <circle key={i} cx={s.x} cy={-s.y} r={s.r} fill="#1a1b26" />
      ))}
      {layout.selfie && (
        <g
          transform={`translate(${layout.selfie.x} ${-layout.selfie.y}) scale(${layout.selfie.r})`}
          opacity={display.cutout === 'under' ? 0.45 : 1}
        >
          <circle r="1" fill="#08080c" />
          <circle r="0.62" fill="#22406c" />
          <circle cx="-0.2" cy="-0.22" r="0.18" fill="#a9cbff" />
        </g>
      )}
      {layout.light && (
        <circle cx={layout.light.x} cy={-layout.light.y} r={layout.light.r} fill="#58cf90" />
      )}
      {layout.keys.map((k) => (
        <Key key={k.kind} k={k} ink={ink} colour={front.colour} finger={mark === 'finger'} />
      ))}
      {mark && (
        <FrontMark
          mark={mark}
          screen={screen}
          home={layout.keys.some((k) => k.kind === 'home' || k.kind === 'pill')}
        />
      )}
    </svg>
  );
});

type Rect = { x: number; y: number; width: number; height: number; radius: number };

/** The clock and the battery make way for a hole in their corner. */
function StatusBar({ screen, cutout, kind }: { screen: Rect; cutout: Rect | null; kind: Cutout }) {
  const y = -screen.y - screen.height / 2 + 4.6;
  const inset = 2.6 + screen.radius * 0.34;
  const past = cutout ? Math.abs(cutout.x) + cutout.width / 2 + 1.6 : 0;
  const left =
    kind === 'punchLeft' ? -(cutout!.x + cutout!.width / 2 + 1.6) : screen.width / 2 - inset;
  const right = kind === 'punchRight' ? past - (cutout!.width + 3.2) : screen.width / 2 - inset;
  return (
    <g fill={LIT}>
      <text x={-left} y={y} fontSize="3.4" fontWeight="600" dominantBaseline="middle">
        10:24
      </text>
      <rect x={right - 5} y={y - 1.4} width="4.6" height="2.4" rx="0.8" />
      <rect x={right - 0.2} y={y - 0.7} width="0.5" height="1" rx="0.25" />
    </g>
  );
}

const FINGER = [
  'M-3 2.6C-3.4-1-2.4-3.6 0-3.6S3.6-1 3 3',
  'M-1.6 3.6C-2-.4-1.6-2.1 0-2.1S1.9-.4 1.5 4',
  'M0 4.2C.2 1.4 0 .6 0-.6',
];
export function Finger({
  x,
  y,
  size = 1,
  colour = LIT,
}: {
  x: number;
  y: number;
  size?: number;
  colour?: string;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size})`}
      fill="none"
      stroke={colour}
      strokeWidth="0.7"
      strokeLinecap="round"
    >
      {FINGER.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}

function FrontMark({
  mark,
  screen,
  home,
}: {
  mark: NonNullable<FrontProps['mark']>;
  screen: Rect;
  home: boolean;
}) {
  const [left, top] = [screen.x - screen.width / 2, -screen.y - screen.height / 2];
  const [right, low] = [left + screen.width, top + screen.height];
  if (mark === 'diagonal')
    return (
      <g stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none">
        <path d={`M${left + 7} ${low - 7}L${right - 7} ${top + 7}`} strokeDasharray="0.1 4.2" />
        <path
          d={`M${left + 5} ${low - 13}V${low - 5}H${left + 13}M${right - 5} ${top + 13}V${top + 5}H${right - 13}`}
        />
      </g>
    );
  if (mark === 'code')
    return (
      <g fill="#ffffff" fillOpacity="0.88">
        {Array.from({ length: 12 }, (_, i) => (
          <circle
            key={i}
            cx={((i % 3) - 1) * 13}
            cy={low - 41 + Math.floor(i / 3) * 11}
            r="4.1"
            opacity={i === 9 || i === 11 ? 0 : 1}
          />
        ))}
      </g>
    );
  const face = mark === 'face' || mark === 'both';
  return (
    <>
      {!home && mark === 'both' && <Finger x={18} y={top + 30} size={2.3} />}
      {!home && mark === 'finger' && (
        <g>
          <circle cx="0" cy={low - 22} r="9" fill="#fff" fillOpacity="0.16" />
          <Finger x={0} y={low - 22} size={1.5} />
        </g>
      )}
      {face && (
        <g
          transform={`translate(${mark === 'both' ? -15 : 0} ${top + 30})`}
          fill="none"
          stroke={LIT}
          strokeWidth="1.3"
          strokeLinecap="round"
        >
          <path d="M-13-7V-10A3 3 0 0 1-10-13H-7M7-13H10A3 3 0 0 1 13-10V-7M13 7V10A3 3 0 0 1 10 13H7M-7 13H-10A3 3 0 0 1-13 10V7" />
          <path d="M-4.6-4V-2M4.6-4V-2M0-3.4V1.4H-1.4M-4.6 5.4C-2 7.8 2 7.8 4.6 5.4" />
        </g>
      )}
    </>
  );
}

function Key({ k, ink, colour, finger }: { k: FrontKey; ink: Hex; colour: Hex; finger: boolean }) {
  const [x, y, s] = [k.x, -k.y, Math.min(k.width, k.height)];
  const line = {
    fill: 'none',
    stroke: ink,
    strokeWidth: s * 0.08,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  if (k.kind.startsWith('touch'))
    return (
      <g
        transform={`translate(${x} ${y}) scale(${s / 10})`}
        {...line}
        strokeWidth="1.1"
        opacity="0.85"
      >
        {k.kind === 'touchBack' && <path d="M1.4-3.4-2.4 0 1.4 3.4" />}
        {k.kind === 'touchHome' && <path d="M-4 0 0-3.6 4 0M-2.6-1V3.6H2.6V-1" />}
        {k.kind === 'touchMenu' && <path d="M-3.6-2.8H3.6M-3.6 0H3.6M-3.6 2.8H3.6" />}
      </g>
    );
  const body = (
    <path d={boxPath(k)} fill={colour} stroke={ink} strokeOpacity="0.4" strokeWidth="0.35" />
  );
  if (k.kind === 'home' || k.kind === 'pill')
    return (
      <g>
        {body}
        <path
          d={boxPath({ ...k, width: k.width * 0.86, height: k.height * 0.8, radius: s * 0.4 })}
          fill={ink}
          fillOpacity="0.08"
        />
        {finger ? (
          <Finger x={x} y={y} size={s / 13} colour={ink} />
        ) : (
          k.kind === 'home' && (
            <rect
              x={x - s * 0.17}
              y={y - s * 0.17}
              width={s * 0.34}
              height={s * 0.34}
              rx={s * 0.09}
              {...line}
              strokeWidth="0.5"
            />
          )
        )}
      </g>
    );
  if (k.kind === 'ball')
    return (
      <g>
        {body}
        <circle cx={x} cy={y} r={s * 0.36} fill="#c9ccd2" />
        <circle cx={x - s * 0.1} cy={y - s * 0.12} r={s * 0.13} fill="#fff" />
      </g>
    );
  const tone = { call: '#3fbf5f', end: '#e8483f' }[k.kind as 'call'] ?? ink;
  return (
    <g>
      {body}
      <rect
        x={x - k.width * 0.22}
        y={y - 0.45}
        width={k.width * 0.44}
        height="0.9"
        rx="0.45"
        fill={tone}
      />
    </g>
  );
}

// ---------------------------------------------------------------- the edges

/** The outline of the phone seen from one of its edges, as three layers. */
function slabs(s: BodyShape, half: number) {
  const layer = (points: { inset: number; z: number }[]) => {
    const right = points.map((p) => `${(half - p.inset).toFixed(2)} ${(-p.z).toFixed(2)}`);
    const left = points.map((p) => `${(p.inset - half).toFixed(2)} ${(-p.z).toFixed(2)}`).reverse();
    return `M${[...right, ...left].join('L')}Z`;
  };
  return { back: layer(s.back), glass: layer(s.glass), frame: layer(s.frame.slice(1, -1)) };
}

interface EdgeProps extends Parts<'body' | 'display' | 'details' | 'inside'> {
  frame: Hex;
  back: Hex;
  side: Side;
  /** A part to put in the middle, or a place in mm. */
  at?: EdgePart['kind'] | number;
  /** Millimetres of edge to show. */
  span: number;
  aspect?: number;
  /** Stand it upright, for the sides. */
  tall?: boolean;
  finger?: boolean;
  /** Kinds of part to ring, with a space between them. */
  point?: string;
  /** Show the edge as it would be with these instead. */
  port?: PhoneDesign['details']['port'];
  grille?: PhoneDesign['details']['grille'];
  sideKey?: PhoneDesign['details']['sideKey'];
  headphone?: boolean;
  simTray?: boolean;
  stylus?: boolean;
  antennaLines?: boolean;
}

/** An edge of this phone, straight on. */
export const EdgePicture = memo(function EdgePicture({
  body,
  display,
  inside,
  frame,
  back,
  side,
  at = 0,
  span,
  aspect = 4 / 3,
  tall,
  finger,
  point = '',
  ...p
}: EdgeProps) {
  const id = useId();
  const details = {
    ...p.details,
    port: p.port ?? p.details.port,
    grille: p.grille ?? p.details.grille,
    sideKey: p.sideKey ?? p.details.sideKey,
    headphone: p.headphone ?? p.details.headphone,
    simTray: p.simTray ?? p.details.simTray,
    stylus: p.stylus ?? p.details.stylus,
    antennaLines: p.antennaLines ?? p.details.antennaLines,
  };
  const design = whole({ body, display, details, inside });
  const s = bodyShape(design);
  const parts = edgeLayout(design).parts.filter((e) => e.side === side);
  const upright = side === 'left' || side === 'right';
  const half = (upright ? body.height : body.width) / 2;
  const { back: rear, glass, frame: band } = slabs(s, half);
  const middle = typeof at === 'number' ? at : (parts.find((e) => e.kind === at)?.at ?? 0);
  const [w, h] = tall ? [span * aspect, span] : [span, span / aspect];
  const turn = side === 'left' ? 'rotate(-90) scale(1 -1)' : 'rotate(-90)';
  const edge = { x1: -half, x2: half, y1: 0, y2: 0, gradientUnits: 'userSpaceOnUse' } as const;
  const soft = Math.min(0.49, body.radius / (half * 2));
  return (
    <svg
      viewBox={
        tall ? `${-w / 2} ${-middle - h / 2} ${w} ${h}` : `${middle - w / 2} ${-h / 2} ${w} ${h}`
      }
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.26" />
        </linearGradient>
        <linearGradient id={`${id}e`} {...edge}>
          <stop offset="0" stopColor="#000" stopOpacity="0.34" />
          <stop offset={soft} stopColor="#000" stopOpacity="0" />
          <stop offset={1 - soft} stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.34" />
        </linearGradient>
      </defs>
      <g transform={tall ? turn : undefined}>
        <path d={rear} fill={back} stroke="#00000030" strokeWidth="0.15" />
        <path d={glass} fill="#1b1c22" stroke="#ffffff30" strokeWidth="0.15" />
        <path d={band} fill={frame} stroke="#00000028" strokeWidth="0.15" />
        <path d={band} fill={`url(#${id})`} />
        <path d={band} fill={`url(#${id}e)`} />
        <g transform={`translate(0 ${-(s.wall.from + s.wall.to) / 2})`}>
          {parts.map((e) => (
            <EdgeItem key={e.kind + e.at} e={e} details={details} half={s.half} finger={finger} />
          ))}
          {parts
            .filter((e) => point.split(' ').includes(e.kind))
            .map((e) => (
              <g key={e.kind} fill="none">
                {[
                  ['#17181a', 0.9],
                  ['#ffffff', 0.45],
                ].map(([stroke, width]) => (
                  <rect
                    key={stroke}
                    x={e.at - e.length / 2 - 1}
                    y={-e.width / 2 - 1}
                    width={e.length + 2}
                    height={e.width + 2}
                    rx={e.width / 2 + 1}
                    stroke={stroke as string}
                    strokeWidth={width}
                  />
                ))}
              </g>
            ))}
        </g>
      </g>
    </svg>
  );
});

const HOLE = { fill: '#0c0c0f', stroke: '#ffffff', strokeOpacity: 0.5, strokeWidth: 0.16 } as const;

function EdgeItem({
  e,
  details,
  half,
  finger,
}: {
  e: EdgePart;
  details: PhoneDesign['details'];
  half: number;
  finger?: boolean;
}) {
  const { at, length: l, width: w, kind } = e;
  const pill = (x: number, long: number, wide: number, props: object = HOLE) => (
    <rect x={x - long / 2} y={-wide / 2} width={long} height={wide} rx={wide / 2} {...props} />
  );
  switch (kind) {
    case 'port':
      return <PortHole at={at} l={l} w={w} port={details.port} />;
    case 'headphone':
      return (
        <g transform={`translate(${at} 0)`}>
          <circle r={w * 0.36} {...HOLE} />
          <circle r={w * 0.26} fill="none" stroke="#c9a55a" strokeWidth="0.22" />
        </g>
      );
    case 'grille': {
      if (details.grille === 'dots') {
        const count = Math.max(2, Math.round(l / 2.2));
        return (
          <g>
            {Array.from({ length: count }, (_, i) => (
              <circle key={i} cx={at + (i - (count - 1) / 2) * (l / count)} r={w / 2} {...HOLE} />
            ))}
          </g>
        );
      }
      if (details.grille === 'slots') {
        const long = (l - 1.6) / 2;
        return (
          <g>
            {pill(at - (long + 1.6) / 2, long, w)}
            {pill(at + (long + 1.6) / 2, long, w)}
          </g>
        );
      }
      const mesh = details.grille === 'mesh';
      return (
        <g>
          {pill(at, l, w, { ...HOLE, fill: mesh ? '#6b6c73' : '#1c1c21' })}
          <path
            d={`M${at - l / 2 + w / 2} ${-w * 0.2}H${at + l / 2 - w / 2}M${at - l / 2 + w / 2} ${w * 0.2}H${at + l / 2 - w / 2}`}
            stroke={mesh ? '#0c0c0f' : '#50515a'}
            strokeWidth="0.42"
            strokeLinecap="round"
            strokeDasharray="0.01 0.8"
          />
        </g>
      );
    }
    case 'microphone':
      return <circle cx={at} r="0.5" fill="#0c0c0f" />;
    case 'infrared':
      return <circle cx={at} r={w / 2} fill="#3a0f1c" stroke="#ffffff50" strokeWidth="0.16" />;
    case 'antenna':
      return <rect x={at - 0.5} y={-half} width="1" height={half * 2} fill="#000" opacity="0.28" />;
    case 'tray':
      return (
        <g>
          {pill(at, l, w, {
            fill: '#ffffff18',
            stroke: '#000',
            strokeOpacity: 0.55,
            strokeWidth: 0.24,
          })}
          <circle cx={at - l / 2 + 1.8} r="0.5" fill="#0c0c0f" />
        </g>
      );
    case 'stylus':
      return (
        <g>
          {pill(at, l, w, {
            fill: details.keyColour,
            stroke: '#000',
            strokeOpacity: 0.6,
            strokeWidth: 0.26,
          })}
          {pill(at, l * 0.62, w * 0.5, { fill: '#ffffff30' })}
        </g>
      );
    default:
      return (
        <g>
          <rect
            x={at - l / 2}
            y={-w / 2 + 0.25}
            width={l}
            height={w}
            rx={w / 2}
            fill="#000"
            opacity="0.35"
          />
          {pill(at, l, w, {
            fill: details.keyColour,
            stroke: '#000',
            strokeOpacity: 0.4,
            strokeWidth: 0.16,
          })}
          <rect
            x={at - l / 2 + 0.6}
            y={-w / 2 + 0.3}
            width={l - 1.2}
            height={w * 0.3}
            rx={w * 0.15}
            fill="#fff"
            opacity="0.28"
          />
          {kind === 'mute' && (
            <rect
              x={at - l * 0.36}
              y={-w * 0.3}
              width={l * 0.4}
              height={w * 0.6}
              rx={w * 0.3}
              fill="#e8743b"
            />
          )}
          {kind === 'power' && finger && <Finger x={at} y={0} size={w / 10} colour="#fff" />}
        </g>
      );
  }
}

function PortHole({
  at,
  l,
  w,
  port,
}: {
  at: number;
  l: number;
  w: number;
  port: PhoneDesign['details']['port'];
}) {
  if (port === 'barrel')
    return (
      <g transform={`translate(${at} 0)`}>
        <circle r={w / 2} {...HOLE} />
        <circle r={w * 0.15} fill="#c9ccd2" />
      </g>
    );
  if (port === 'magnetic')
    return (
      <g transform={`translate(${at} 0)`}>
        <rect x={-l / 2} y={-w / 2} width={l} height={w} rx={w / 2} {...HOLE} fill="#3a3b41" />
        {[-2, -1, 0, 1, 2].map((i) => (
          <circle key={i} cx={i * l * 0.17} r={Math.min(0.62, w * 0.24)} fill="#d6ae5e" />
        ))}
      </g>
    );
  const reversible = port === 'reversible';
  // Wedge-shaped plugs only go in one way up.
  const taper = port === 'micro' ? 1.1 : 0.9;
  const path = reversible
    ? `M${-l / 2 + w / 2} ${-w / 2}H${l / 2 - w / 2}A${w / 2} ${w / 2} 0 0 1 ${l / 2 - w / 2} ${w / 2}H${-l / 2 + w / 2}A${w / 2} ${w / 2} 0 0 1 ${-l / 2 + w / 2} ${-w / 2}Z`
    : `M${-l / 2} ${-w / 2}H${l / 2}V${w * 0.08}L${l / 2 - taper} ${w / 2}H${-l / 2 + taper}L${-l / 2} ${w * 0.08}Z`;
  const long = l * (reversible ? 0.68 : 0.6);
  const pins = reversible ? 12 : 5;
  return (
    <g transform={`translate(${at} 0)`}>
      <path d={path} {...HOLE} strokeLinejoin="round" />
      <rect x={-long / 2} y={-w * 0.13} width={long} height={w * 0.26} rx="0.15" fill="#2a2b31" />
      {Array.from({ length: pins }, (_, i) => (
        <rect
          key={i}
          x={((i + 0.5) / pins - 0.5) * long * 0.94 - 0.14}
          y={-w * 0.09}
          width="0.28"
          height={w * 0.18}
          fill="#d6ae5e"
        />
      ))}
    </g>
  );
}

/** The pen, halfway out of its home in the lower edge. */
export const StylusPicture = memo(function StylusPicture({
  body,
  display,
  front,
  details,
  frame,
}: Parts<'body' | 'display' | 'front' | 'details'> & { frame: Hex }) {
  const id = useId();
  const design = whole({ body, display, front, details: { ...details, stylus: true } });
  const pen = edgeLayout(design).parts.find((p) => p.kind === 'stylus');
  const x = pen?.at ?? -body.width / 2 + 12;
  const low = body.height / 2;
  const w = body.width * 0.9;
  return (
    <svg
      viewBox={`${-body.width / 2 - 5} ${low - 28} ${w} ${w * 0.75}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id={id}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {['fill', 'light'].map((layer) => (
        <rect
          key={layer}
          x={x - 2.6}
          y={low - 20}
          width="5.2"
          height="39"
          rx="2.2"
          fill={layer === 'fill' ? details.keyColour : `url(#${id})`}
        />
      ))}
      <rect x={x - 2.6} y={low + 12.5} width="5.2" height="0.7" fill="#000" opacity="0.35" />
      <path d={bodyPath(design)} fill={frame} />
      <path
        d={boxPath({
          ...screenBox(design),
          width: body.width - 1.2,
          height: body.height - 1.2,
          y: 0,
        })}
        fill={front.colour}
      />
      <path d={boxPath(screenBox(design))} fill={display.wallpaperColour} />
    </svg>
  );
});

// ---------------------------------------------------------------- screens

export const WallpaperPicture = memo(function WallpaperPicture({
  wallpaper,
  colour,
  width = 82,
  height = 164,
}: {
  wallpaper: Wallpaper;
  colour: Hex;
  width?: number;
  height?: number;
}) {
  return (
    <Painted
      name={`paper ${wallpaper} ${colour}`}
      width={width}
      height={height}
      paint={(c, w, h) => paintWallpaper(c, w, h, wallpaper, colour)}
    />
  );
});

/** The corner of a panel that bends, peeling away. */
function curl(c: Pen, h: number) {
  const [up, along] = [h * 0.6, h * 0.42];
  area(c, '#c4c7cd', `M0 ${up} ${along} ${h} 0 ${h}Z`);
  const g = c.createLinearGradient(0, h, along * 0.72, up + h * 0.08);
  g.addColorStop(0.42, '#8b8e96');
  g.addColorStop(0.6, '#f4f5f7');
  g.addColorStop(1, '#a4a7ae');
  c.fillStyle = g;
  c.shadowColor = 'rgba(0,0,0,0.6)';
  c.shadowBlur = h * 0.05;
  c.beginPath();
  c.moveTo(0, up);
  c.quadraticCurveTo(along * 0.3, up + h * 0.06, along * 0.74, up + h * 0.09);
  c.quadraticCurveTo(along * 0.72, up + h * 0.26, along, h);
  c.closePath();
  c.fill();
  c.shadowBlur = 0;
}

/** The same dark picture on every panel, with its pixels under a loupe. */
function paintPanel(c: Pen, w: number, h: number, panel: Panel, colour: Hex) {
  const { contrast, kind, maxBrightness } = panel;
  paintWallpaper(c, w, h, 'orbit', colour);
  // Weak panels wash colour out, and light leaks through their black.
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = `rgba(128,128,128,${((1 - panel.colour) * 0.7).toFixed(3)})`;
  c.fillRect(0, 0, w, h);
  const leak = kind === 'lcd' ? Math.round((1 - contrast) * 84) : 0;
  c.globalCompositeOperation = 'screen';
  c.fillStyle = `rgb(${leak},${leak + 2},${Math.round(leak * 1.2)})`;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  const power = Math.log2(maxBrightness / 250) / 4.6;
  c.fillStyle = `rgba(0,0,0,${(0.5 * Math.max(0, 1 - power * 1.3)).toFixed(3)})`;
  c.fillRect(0, 0, w, h);
  // A bright panel makes the sunlit side of the planet glare.
  const glare = c.createRadialGradient(w * 0.36, h * 0.44, 0, w * 0.36, h * 0.44, h * 0.62);
  glare.addColorStop(0, `rgba(255,244,226,${(0.78 * power).toFixed(2)})`);
  glare.addColorStop(1, 'rgba(255,226,190,0)');
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = glare;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over';
  if (panel.flexible) curl(c, h);
  const [x, y, r] = [w * 0.72, h * 0.62, h * 0.33];
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = `rgb(${leak * 0.7},${leak * 0.7},${leak * 0.85})`;
  c.fill();
  c.clip();
  const vivid = (hue: [number, number, number]) => {
    const grey = 120;
    return `rgb(${hue.map((v) => Math.round(grey + (v - grey) * (0.35 + panel.colour * 0.65))).join()})`;
  };
  const [red, green, blue] = [vivid([255, 58, 44]), vivid([54, 224, 84]), vivid([52, 98, 255])];
  const step = r * 0.52;
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      const [px, py] = [x + i * step, y + j * step];
      if (kind === 'lcd')
        [red, green, blue].forEach((tone, k) =>
          block(
            c,
            tone,
            px + (k - 1.5) * step * 0.32,
            py - step * 0.42,
            step * 0.24,
            step * 0.84,
            step * 0.04,
          ),
        );
      else {
        // Small green dots between larger red and blue ones.
        const tone = (i + j) % 2 ? red : blue;
        const dots = (dx: number, dy: number, size: number) => {
          oval(c, tone, px + dx, py + dy, step * 0.3 * size);
          oval(c, green, px + step / 2 + dx, py + step / 2 + dy, step * 0.2 * size);
        };
        if (panel.id === 'oledTandem') {
          c.globalAlpha = 0.45;
          dots(step * 0.13, step * 0.15, 1);
          c.globalAlpha = 1;
        }
        dots(0, 0, panel.id === 'oledClear' ? 1.24 : 1);
        if (panel.id === 'oledMicroLens')
          for (const [dx, dy] of [
            [0, 0],
            [0.5, 0.5],
          ] as const)
            oval(
              c,
              'rgba(255,255,255,0.75)',
              px + (dx - 0.08) * step,
              py + (dy - 0.09) * step,
              step * 0.075,
            );
      }
    }
  c.restore();
  c.lineWidth = h * 0.022;
  c.strokeStyle = '#ffffff';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
}
export const PanelPicture = memo(function PanelPicture({
  panel,
  colour,
}: {
  panel: Panel;
  colour: Hex;
}) {
  return (
    <Painted
      name={`panel ${panel.id} ${colour}`}
      width={174}
      height={130}
      paint={(c, w, h) => paintPanel(c, w, h, panel, colour)}
    />
  );
});

/** Five millimetres of screen under a loupe, drawn with the pixels there really are. */
export const SharpnessPicture = memo(function SharpnessPicture({ ppi }: { ppi: number }) {
  const across = Math.max(6, Math.round((ppi / 25.4) * 5));
  return (
    <Painted
      name={`sharp ${across}`}
      width={174}
      height={130}
      paint={(c, w, h) => {
        const small = blank(across, (across * h) / w);
        const u = across / 100;
        small.fillStyle = '#fbfaf7';
        small.fillRect(0, 0, across, across);
        small.scale(u, u);
        oval(small, '#f2663c', 79, 25, 13);
        oval(small, '#ffc229', 88, 32, 9);
        stroke(small, '#2f7f8c', 1.6, 64, 62, 72, 52, 80, 57, 94, 43);
        small.fillStyle = '#17181a';
        small.font = '600 62px "Instrument Sans Variable", sans-serif';
        small.fillText('Aa', 3, 52);
        small.font = '500 11px "Instrument Sans Variable", sans-serif';
        small.fillText('the small print', 5, 68);
        c.imageSmoothingEnabled = false;
        c.drawImage(small.canvas, 0, 0, w, h);
      }}
    />
  );
});

/** Every place a ball is drawn in as it crosses the screen in an eighth of a second. */
export const MotionPicture = memo(function MotionPicture({ hertz }: { hertz: number }) {
  const count = Math.round(hertz / 8);
  const spots = Array.from({ length: count }, (_, i) => i / (count - 1));
  return (
    <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="100" height="60" fill="#17181c" />
      {spots.map((t) => (
        <circle
          key={t}
          cx={14 + t * 72}
          cy={43 - Math.sin(t * Math.PI * 0.94 + 0.1) * 26}
          r="7"
          fill="#ff8a4c"
          fillOpacity={0.12 + 0.88 * t ** 3}
          stroke="#fff"
          strokeOpacity={0.25 + t * 0.5}
          strokeWidth="0.5"
        />
      ))}
    </svg>
  );
});

/** A corner of each glass after a year of keys and one bad fall. */
export const GlassPicture = memo(function GlassPicture({
  glass,
  colour,
}: {
  glass: Glass;
  colour: Hex;
}) {
  const id = useId();
  const roll = dice(glass.id.length * 37 + Math.round(glass.scratch * 100));
  const scratches = Array.from({ length: Math.round((1 - glass.scratch) ** 1.4 * 46) }, () => {
    const [x, y, a, l] = [12 + roll() * 84, 12 + roll() * 60, roll() * 3.1, 3 + roll() ** 2 * 26];
    return `M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a) * l * 0.5 + 1).toFixed(1)} ${(Math.sin(a) * l * 0.5 - 1).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}`;
  });
  const damage = Math.max(0, 0.86 - glass.toughness);
  const cracks = Array.from({ length: Math.round(damage * 15) }, (_, i) => {
    let [x, y] = [22, 20];
    const a = 0.12 + (i / Math.max(1, Math.round(damage * 15) - 1)) * 1.35;
    let path = `M${x} ${y}`;
    for (let k = 0; k < 2 + damage * 9; k++) {
      const turn = a + (roll() - 0.5) * 0.8;
      const step = 5 + roll() * 9;
      x += Math.cos(turn) * step;
      y += Math.sin(turn) * step;
      path += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return path;
  });
  const paper = glass.id === 'paperGlass';
  const shine = { clearCoat: 0.07, paperGlass: 0 }[glass.id] ?? 0.34;
  return (
    <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <clipPath id={id}>
          <path d="M8 92V26A18 18 0 0 1 26 8H120V92Z" />
        </clipPath>
      </defs>
      <path d="M5 95V25A20 20 0 0 1 25 5H120V95Z" fill="#b9bdc3" />
      <g clipPath={`url(#${id})`}>
        <rect width="120" height="95" fill={colour} />
        <circle cx="84" cy="66" r="42" fill="#000" opacity="0.14" />
        <circle cx="84" cy="66" r="24" fill="#fff" opacity="0.2" />
        <path d="M30 0H62L22 95H-10ZM70 0H78L38 95H30Z" fill="#fff" opacity={shine} />
        {paper && <rect width="120" height="95" fill="#fff" opacity="0.26" />}
        <path
          d={scratches.join('')}
          fill="none"
          stroke="#fff"
          strokeWidth="0.45"
          strokeOpacity="0.8"
          strokeLinecap="round"
        />
        <path
          d={cracks.join('')}
          fill="none"
          stroke="#000"
          strokeWidth="1.1"
          strokeOpacity="0.28"
          strokeLinejoin="round"
          transform="translate(0.5 0.6)"
        />
        <path
          d={cracks.join('')}
          fill="none"
          stroke="#fff"
          strokeWidth="0.75"
          strokeLinejoin="round"
        />
        {cracks.length > 3 && (
          <circle
            cx="22"
            cy="20"
            r={2 + damage * 5}
            fill="#fff"
            fillOpacity="0.5"
            stroke="#fff"
            strokeWidth="0.5"
          />
        )}
      </g>
    </svg>
  );
});

// ---------------------------------------------------------------- inside

const marks = new Map<string, string>();
/** The maker's mark as a stencil, so it takes the colour of what it is on. */
export function MakerMark({ maker, size }: { maker: string; size: number }) {
  let url = marks.get(maker);
  if (!url) {
    const c = blank(96, 96);
    c.scale(96, 96);
    c.fillStyle = c.strokeStyle = '#000';
    makerMark(c, maker);
    marks.set(maker, (url = `url(${c.canvas.toDataURL()})`));
  }
  return (
    <i
      className="parts-mark"
      style={{ width: size, height: size, maskImage: url, WebkitMaskImage: url }}
      aria-hidden
    />
  );
}

/** The chip as it lies on the board. */
export function ChipPicture({ chip }: { chip: Chip }) {
  return (
    <span className="parts-chip" aria-hidden>
      <MakerMark maker={chip.maker} size={24} />
      <b>{chip.name}</b>
      <small className="figure">{chip.node} nm</small>
    </span>
  );
}

export const gigabytes = (gb: number) =>
  gb < 1 ? `${gb * 1024} MB` : gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`;

/** Memory is made of thin slices, stacked. More of them hold more. */
export const MemoryPicture = memo(function MemoryPicture({
  kind,
  gb,
}: {
  kind: 'ram' | 'storage';
  gb: number;
}) {
  const [least, most] = kind === 'ram' ? [0.125, 24] : [0.5, 2048];
  const count = 1 + Math.round((Math.log2(gb / least) / Math.log2(most / least)) * 7);
  const [top, left, right] =
    kind === 'ram' ? ['#2e3036', '#17181c', '#212228'] : ['#35506e', '#1c2c3e', '#26394f'];
  const y = (i: number) => 52 - i * 4.6;
  return (
    <svg viewBox="0 0 100 82" aria-hidden>
      <path d="M50 78 10 58 50 38 90 58Z" fill="#000" opacity="0.13" />
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(50 ${y(i)})`}>
          <path d="M-34 0V3.4L0 20.4V17Z" fill={left} />
          <path d="M34 0V3.4L0 20.4V17Z" fill={right} />
          <path d="M-34 0 0-17 34 0 0 17Z" fill={top} />
          <path d="M-34 0 0 17 34 0" fill="none" stroke="#d6ae5e" strokeWidth="0.7" opacity="0.8" />
        </g>
      ))}
      <text
        transform={`translate(50 ${y(count - 1)}) matrix(0.89 0.445 -0.89 0.445 0 0)`}
        textAnchor="middle"
        y="4"
        fontSize="12"
        fontWeight="700"
        fill="#fff"
      >
        {gigabytes(gb)}
      </text>
    </svg>
  );
});

/** Colours of a heat camera, from 25 to 50 degrees. */
function glowOf(celsius: number): [number, number, number] {
  const stops = [
    [24, 16, 74],
    [92, 24, 128],
    [196, 44, 104],
    [244, 112, 40],
    [255, 206, 84],
    [255, 250, 220],
  ];
  const at = Math.min(0.9999, Math.max(0, (celsius - 25) / 25)) * (stops.length - 1);
  const [a, b] = [stops[Math.floor(at)]!, stops[Math.floor(at) + 1]!];
  return a.map((v, i) => v + (b[i]! - v) * (at % 1)) as [number, number, number];
}

/** What each cooler looks like from above, on a phone lying on its side. The chip is at 0, 0. */
const COOLERS: Record<string, ReactNode> = {
  none: null,
  foil: <path d="M-11-10H13V11H-11Z" strokeDasharray="2 1.6" />,
  plate: <path d="M-20-22H34V22H-20ZM-16-18v.1M30-18v.1M-16 18v.1M30 18v.1" />,
  graphite: <path d="M-34-26H88V26H-34Z" strokeDasharray="0.1 2.4" />,
  graphiteStack: <path d="M-34-26H80V20H-34ZM-28 20V26H88V-20H80" />,
  graphene: (
    <path d="M-34-26H88V26H-34ZM24-12l6 3.500v7l-6 3.500-6-3.500v-7ZM36-12l6 3.500v7l-6 3.500-6-3.500v-7ZM48-12l6 3.500v7l-6 3.500-6-3.500v-7ZM60-12l6 3.500v7l-6 3.500-6-3.500v-7ZM30-1.500l6 3.500v7l-6 3.500-6-3.500v-7ZM42-1.500l6 3.500v7l-6 3.500-6-3.500v-7ZM54-1.500l6 3.500v7l-6 3.500-6-3.500v-7Z" />
  ),
  heatPipe: <path d="M-12-5H48C64-5 58 18 72 18H88V24H68C50 24 54 5 44 5H-12Z" />,
  vapour: (
    <path d="M-16-18H20C28-18 26-10 34-10H58V20H-16ZM-6 14v.1M4 14v.1M14 14v.1M24 14v.1M34 14v.1M44 14v.1" />
  ),
  vapourLarge: (
    <path d="M-30-25H40C48-25 46-18 54-18H88V25H-30ZM-20 19v.1M-6 19v.1M8 19v.1M22 19v.1M36 19v.1M50 19v.1M64 19v.1M78 19v.1" />
  ),
  vapourSteel: <path d="M-28-24H40C48-24 46-17 54-17H84V24H-28ZM-22 18H78" />,
  fan: (
    <path d="M44 0a15 15 0 1 0 30 0 15 15 0 1 0-30 0M59 0C52-3 52-10 58-13M59 0C66 3 66 10 60 13M59 0C62-7 69-7 72-1M59 0C56 7 49 7 46 1M80-20V20M85-20V20M-10-4H42M-10 4H42" />
  ),
  pump: (
    <path d="M-10-14H76C88-14 88 14 76 14H-10C-22 14-22-14-10-14ZM30 14a7 7 0 1 0 14 0 7 7 0 1 0-14 0M34 14l3 3 4-6" />
  ),
};

/**
 * This phone through a heat camera during a long game. The wider the cooler
 * carries the heat, the cooler its brightest spot.
 */
export const CoolingPicture = memo(function CoolingPicture({
  cooling,
  skin,
  body,
}: { cooling: Cooling; skin: number } & Parts<'body'>) {
  const id = useId();
  const [long, wide] = [body.height, body.width];
  const chip = -long * 0.24;
  return (
    <span className="parts-heat">
      <Painted
        name={`heat ${cooling.id} ${skin.toFixed(1)} ${long}`}
        width={174}
        height={130}
        paint={(c, w, h) => {
          const small = blank(58, 43);
          const picture = small.createImageData(58, 43);
          const reach = 16 + cooling.watts * 6;
          const peak = skin + 9 - cooling.watts * 0.55;
          const edge = 25 + (skin - 25) * Math.min(0.92, 0.12 + cooling.watts * 0.075);
          for (let j = 0; j < 43; j++)
            for (let i = 0; i < 58; i++) {
              const x = ((i + 0.5) / 58 - 0.5) * (long + 14) - chip;
              const y = ((j + 0.5) / 43 - 0.5) * (long + 14) * 0.75;
              const r = Math.hypot(x / (reach * 1.25), y / reach);
              const t = edge + (peak - edge) * Math.exp(-(r ** 1.7));
              const [red, green, blue] = glowOf(t);
              picture.data.set([red, green, blue, 255], (j * 58 + i) * 4);
            }
          small.putImageData(picture, 0, 0);
          c.imageSmoothingQuality = 'high';
          c.drawImage(small.canvas, 0, 0, w, h);
        }}
      />
      <svg
        viewBox={`${-long / 2 - 7} ${-(long + 14) * 0.375} ${long + 14} ${(long + 14) * 0.75}`}
        aria-hidden
      >
        <defs>
          <mask id={id}>
            <rect x="-200" y="-200" width="400" height="400" fill="#fff" />
            <rect
              x={-long / 2}
              y={-wide / 2}
              width={long}
              height={wide}
              rx={body.radius}
              fill="#000"
            />
          </mask>
        </defs>
        <rect
          className="parts-heat-around"
          x="-200"
          y="-200"
          width="400"
          height="400"
          mask={`url(#${id})`}
        />
        <g transform={`translate(${chip} 0)`}>
          <rect
            x="-7"
            y="-7"
            width="14"
            height="14"
            rx="1.5"
            fill="#00000050"
            stroke="#fff"
            strokeWidth="1.1"
          />
          <g className="parts-cooler">{COOLERS[cooling.id]}</g>
        </g>
      </svg>
    </span>
  );
});

/** A battery after half an hour on the charger. */
export const ChargePicture = memo(function ChargePicture({
  share,
  pad,
}: {
  share: number;
  pad?: boolean;
}) {
  return (
    <svg viewBox="0 0 100 75" aria-hidden>
      {pad && (
        <g fill="none" stroke="var(--muted)" strokeWidth="1.4">
          <ellipse cx="50" cy="60" rx="38" ry="9" />
          <ellipse cx="50" cy="60" rx="26" ry="6" />
          <ellipse cx="50" cy="60" rx="13" ry="3" />
        </g>
      )}
      <g transform={pad ? 'translate(0 -10)' : undefined}>
        <rect x="12" y="20" width="70" height="35" rx="8" fill="var(--panel)" />
        <rect x="83.500" y="30" width="5" height="15" rx="2.500" fill="var(--muted)" />
        <rect
          x="16"
          y="24"
          width={62 * share}
          height="27"
          rx={Math.min(5, 31 * share)}
          fill="var(--accent-line)"
        />
        <rect
          x="12"
          y="20"
          width="70"
          height="35"
          rx="8"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2"
        />
        {share > 0 ? (
          <path
            d="M50 27 40 39.500H47L44.500 48 55 35.500H48Z"
            fill="var(--ink)"
            stroke="var(--panel)"
            strokeWidth="1.6"
            paintOrder="stroke"
          />
        ) : (
          <path
            d="M40 31 54 44M54 31 40 44"
            stroke="var(--muted)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}
      </g>
    </svg>
  );
});

/** A mast, with one more wave for each generation. */
export const ModemPicture = memo(function ModemPicture({ modem }: { modem: Modem }) {
  const waves = Math.round((modem.generation - 1.5) * 1.25);
  const name = `${Math.floor(modem.generation)}G${modem.generation % 1 >= 0.5 ? '+' : ''}`;
  return (
    <svg viewBox="0 0 100 75" aria-hidden>
      <path
        d="M18 66 26 26 34 66M20.500 54H31.500M22.500 44H29.500M20.500 54 29.500 44M31.500 54 22.500 44"
        className="parts-line"
        strokeWidth="2"
      />
      <circle cx="26" cy="22" r="3.600" fill="var(--ink)" />
      <g fill="none" stroke="var(--accent-line)" strokeWidth="3" strokeLinecap="round">
        {Array.from({ length: waves }, (_, i) => {
          const r = 10 + i * 7.5;
          return (
            <path
              key={i}
              d={`M${26 + r * 0.8} ${22 - r * 0.6}A${r} ${r} 0 0 1 ${26 + r * 0.8} ${22 + r * 0.6}`}
            />
          );
        })}
      </g>
      <text x="92" y="66" textAnchor="end" fontSize="21" fontWeight="700" fill="var(--ink)">
        {name}
      </text>
      {modem.id.includes('atellite') && (
        <g transform="translate(82 15) rotate(-28)" fill="var(--ink)">
          <rect x="-4" y="-5" width="8" height="10" rx="1.500" />
          <path d="M-15-4H-6V4H-15ZM6-4H15V4H6Z" />
          <path
            d="M0 5V9M-3 11A3 3 0 0 1 3 11"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="1.400"
          />
        </g>
      )}
    </svg>
  );
});

/** Where the sound comes out of this phone, lying on its side. */
export const SpeakerPicture = memo(function SpeakerPicture({
  body,
  details,
  inside,
  back,
  speakers,
}: Parts<'body' | 'details' | 'inside'> & {
  back: Hex;
  speakers: PhoneDesign['inside']['speakers'];
}) {
  const design = whole({ body, details, inside: { ...inside, speakers } });
  const [long, wide] = [body.height / 2, body.width / 2];
  const from = edgeLayout(design)
    .parts.filter((p) => p.kind === 'grille')
    .map((p) => ({ end: p.side === 'top' ? -1 : 1, y: -p.at }));
  // The second speaker of a pair is the one used for calls.
  if (speakers === 'stereo') from.push({ end: -1, y: 0 });
  return (
    <svg
      viewBox={`${-long - 26} ${-(long + 26) * 0.75} ${(long + 26) * 2} ${(long + 26) * 1.5}`}
      aria-hidden
    >
      <rect
        x={-long}
        y={-wide}
        width={long * 2}
        height={wide * 2}
        rx={body.radius}
        fill={back}
        stroke="#00000030"
      />
      <rect
        x={-long + 3}
        y={-wide + 3}
        width={long * 2 - 6}
        height={wide * 2 - 6}
        rx={Math.max(1, body.radius - 3)}
        fill="#17181c"
      />
      <g fill="none" stroke="var(--accent-line)" strokeWidth="4" strokeLinecap="round">
        {from.map(({ end, y }) =>
          [10, 19, 28].map((r, i) => (
            <path
              key={`${end}${y}${r}`}
              opacity={1 - i * 0.25}
              d={`M${end * (long + r * 0.5)} ${y - r * 0.8}A${r} ${r} 0 0 ${end > 0 ? 1 : 0} ${end * (long + r * 0.5)} ${y + r * 0.8}`}
            />
          )),
        )}
      </g>
    </svg>
  );
});

/** What a tap feels like, as the motor moves. */
export const HapticPicture = memo(function HapticPicture({
  kind,
}: {
  kind: PhoneDesign['inside']['haptics'];
}) {
  const wave = (t: number) => {
    if (kind === 'none' || t < 0.12) return 0;
    const s = t - 0.12;
    // A spinning weight takes time to start and to stop. A precise motor does neither.
    return kind === 'basic'
      ? Math.min(1, s * 5) *
          Math.exp(-Math.max(0, s - 0.3) * 4) *
          Math.sin(s * 52) *
          (0.8 + 0.2 * Math.sin(s * 23))
      : Math.exp(-s * 13) * Math.sin(s * 46) * 1.3;
  };
  const line = Array.from(
    { length: 161 },
    (_, i) => `${6 + i * 0.55} ${(37.5 - wave(i / 160) * 26).toFixed(1)}`,
  );
  return (
    <svg viewBox="0 0 100 75" aria-hidden>
      <path d="M6 37.500H94" stroke="var(--line)" strokeWidth="1.500" />
      <path
        d={`M${line.join('L')}`}
        fill="none"
        stroke={kind === 'none' ? 'var(--muted)' : 'var(--accent-line)'}
        strokeWidth="2.600"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
});

const DROPS = [
  [18, 12],
  [34, 22],
  [66, 10],
  [82, 24],
  [25, 38],
  [76, 42],
  [12, 54],
  [88, 60],
] as const;

/** How wet it may get. */
export const WaterPicture = memo(function WaterPicture({
  kind,
  body,
  back,
}: { kind: PhoneDesign['inside']['water']; back: Hex } & Parts<'body'>) {
  const tall = 34;
  const w = (tall * body.width) / body.height;
  const under = kind === 'ip67' || kind === 'ip68';
  const y = kind === 'ip68' ? 33 : kind === 'ip67' ? 24 : 21;
  return (
    <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {under && (
        <path
          d="M0 12C8 9 16 9 25 12S42 15 50 12 67 9 75 12 92 15 100 12V75H0Z"
          fill="#3f9fc0"
          opacity="0.55"
        />
      )}
      <g transform={`rotate(${under ? 9 : 0} 50 ${y + tall / 2})`}>
        <rect
          x={50 - w / 2}
          y={y}
          width={w}
          height={tall}
          rx={(body.radius / body.height) * tall}
          fill={back}
          stroke="#00000040"
          strokeWidth="0.6"
        />
        <rect
          x={50 - w / 2 + 1}
          y={y + 1}
          width={w - 2}
          height={tall - 2}
          rx={(body.radius / body.height) * tall}
          fill="#17181c"
        />
      </g>
      {kind === 'splash' &&
        DROPS.map(([x, dy]) => (
          <path
            key={x}
            d={`M${x} ${dy}c3 4.500 4 6 4 8a4 4 0 0 1-8 0c0-2 1-3.500 4-8Z`}
            fill="#3f9fc0"
          />
        ))}
      {kind === 'none' && (
        <path
          d="M22 26c4 6 5.500 8 5.500 11a5.500 5.500 0 0 1-11 0c0-3 1.500-5 5.500-11ZM13 48 31 24"
          fill="none"
          stroke="var(--muted)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
      {under && (
        <>
          <path
            d="M0 13.500C8 10.500 16 10.500 25 13.500S42 16.500 50 13.500 67 10.500 75 13.500 92 16.500 100 13.500V75H0Z"
            fill="#3f9fc0"
            opacity="0.3"
          />
          {[
            [72, 26, 1.8],
            [77, 18, 1.2],
            [70, 38, 1.3],
            [28, 30, 1.5],
            [24, 21, 1],
          ].map(([x, dy, r]) => (
            <circle key={x} cx={x} cy={dy} r={r} fill="none" stroke="#fff" strokeWidth="0.9" />
          ))}
          <path
            d={`M92 12V${kind === 'ip68' ? 70 : 41}M89 12H95M89 ${kind === 'ip68' ? 70 : 41}H95`}
            stroke="var(--ink)"
            strokeWidth="1.600"
            strokeLinecap="round"
          />
          <path
            d={kind === 'ip68' ? 'M89 26.500H93M89 41H93M89 55.500H93' : 'M89 26.500H93'}
            stroke="var(--ink)"
            strokeWidth="1.200"
          />
          {kind === 'ip68' && <path d="M0 71H100V75H0Z" fill="#c9b595" />}
        </>
      )}
    </svg>
  );
});

export interface Portion {
  label: string;
  amount: number;
  note: string;
}
const TINTS = ['var(--accent-line)', '#3f7f96', '#e0a53a', '#8a6fc0', '#6f9a5c', '#b9626f'];

/** One bar cut into shares, with the largest ones named. */
export function ShareBar({
  label,
  portions,
  total,
}: {
  label: string;
  portions: Portion[];
  total: number;
}) {
  const sorted = [...portions].sort((a, b) => b.amount - a.amount);
  const named = sorted.slice(0, TINTS.length - 1);
  const rest = sorted.slice(TINTS.length - 1).reduce((sum, p) => sum + p.amount, 0);
  const used = sorted.reduce((sum, p) => sum + p.amount, 0);
  const full = Math.max(total, used);
  return (
    <div className="parts-share" role="group" aria-label={label}>
      <div className="parts-share-bar" data-over={used > total + 1e-6 || undefined}>
        {[...named.map((p) => p.amount), rest].map((amount, i) => (
          <i key={i} style={{ width: `${(amount / full) * 100}%`, background: TINTS[i] }} />
        ))}
        {used > total + 1e-6 && <b style={{ left: `${(total / full) * 100}%` }} />}
      </div>
      <ul>
        {named.map((p, i) => (
          <li key={p.label}>
            <i style={{ background: TINTS[i] }} />
            {p.label} <span className="figure">{p.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small pieces the four panels share
// ---------------------------------------------------------------------------

/** A picture with a few words of warning over it. */
export function Tagged({ tag, children }: { tag?: string | false; children: ReactNode }) {
  return (
    <span className="parts-tagged">
      {children}
      {tag && <b>{tag}</b>}
    </span>
  );
}

/** The parts of a panel, one shown at a time. They stay in reach while the rest scrolls. */
export function PartTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: Record<T, string>;
  value: T;
  onChange(id: T): void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const change = (id: T) => {
    if (id === value) return;
    sound('tap');
    onChange(id);
    let panel = ref.current?.parentElement;
    while (panel && panel.scrollTop === 0) panel = panel.parentElement;
    if (panel) panel.scrollTop = 0;
  };
  const options = (Object.keys(tabs) as T[]).map((id) => ({ id, label: tabs[id] }));
  return (
    <div ref={ref} className="parts-tabs">
      <ChipRow label={label} options={options} value={value} onChange={change} />
    </div>
  );
}

const ICONS = { stop: Ban, warn: TriangleAlert, tip: Lightbulb };

/** What engineering has to say about the open panel, with the remedy one tap away. */
export function Advice({
  problems,
  edit,
  limit = 2,
}: {
  problems: Problem[];
  edit: EditPhone;
  limit?: number;
}) {
  if (!problems.length) return null;
  return (
    <ul className="parts-advice" aria-live="polite">
      {problems.slice(0, limit).map(({ level, title, detail, fix }) => (
        <li key={title} data-level={level}>
          <Icon of={ICONS[level]} size={20} />
          <strong>{title}</strong>
          {fix && (
            <Button
              kind="quiet"
              size="s"
              onClick={() => {
                sound('success');
                edit(fix.apply, `fix:${title}`, `Took advice: ${inline(fix.label)}`);
              }}
            >
              {fix.label}
            </Button>
          )}
          <p>{detail}</p>
        </li>
      ))}
    </ul>
  );
}

/** Problems of some menus. Anything can crowd the inside, so that one always counts. */
export const problemsIn = (design: PhoneDesign, ...groups: Problem['group'][]) =>
  figuresOf(design).problems.filter(
    (p) => groups.includes(p.group) || p.title === 'The insides do not fit',
  );

export const serious = (p: Problem) => p.level !== 'tip';

/** Cards already say when something arrives. */
const LATER = 'Not invented yet';

/** What a change would make impossible to build that is fine now. */
export function newStop(
  design: PhoneDesign,
  change: (d: PhoneDesign) => PhoneDesign,
): Problem | undefined {
  const known = figuresOf(design).problems.map((p) => p.title);
  return figuresOf(change(design)).problems.find(
    (p) => p.level === 'stop' && p.title !== LATER && !known.includes(p.title),
  );
}

/** Short words for what rules a choice out, by the title engineering gives it. */
export const SHORT: Record<string, string> = {
  'The front camera has no space': 'Needs a border for the camera',
  'The face scanner has no space': 'Needs a notch or a pill',
  'The camera cannot hide under this screen': 'Needs a flexible OLED',
  'The reader cannot see through this screen': 'Needs a flexible OLED',
  'The reader has no home button': 'Needs a round or pill button',
  'The front button does not fit': 'Needs a taller lower border',
  'The charging port is too tall': 'Needs a thicker body',
  'The headphone socket is too tall': 'Needs a thicker body',
  'The stylus does not fit': 'Needs a larger body',
  'There is no way to charge it': 'Needs wireless charging',
  'The back blocks wireless charging': 'The back would block it',
  'The insides do not fit': 'Needs more room inside',
  'There is not enough room along the edge': 'No room along the edge',
  'The camera is too large for the back': 'Too big for this back',
};
export interface Verdict {
  /** It can be chosen, but something else then has to give. */
  tag?: string;
  /** The only remedy would be to choose something else. */
  blocked?: string;
}
/** Asks engineering about a choice that has not been made yet. `kept` reads the choice. */
export function verdict(
  design: PhoneDesign,
  change: (d: PhoneDesign) => PhoneDesign,
  kept: (d: PhoneDesign) => unknown,
): Verdict {
  const problem = newStop(design, change);
  if (!problem) return {};
  const words = SHORT[problem.title] ?? problem.title;
  const chosen = kept(change(design));
  const undone = !problem.fix || kept(problem.fix.apply(change(design))) !== chosen;
  return undone ? { blocked: words } : { tag: words };
}
/** The same for a whole list of options. */
export const verdicts = <T extends { id: string }>(
  options: readonly T[],
  ask: (option: T) => Verdict,
): Map<string, Verdict> => new Map(options.map((o) => [o.id, ask(o)]));

export interface Effect {
  label: string;
  value: string;
  /** Share of the bar that is filled. */
  at: number;
  /** A mark to compare with. */
  mark?: number;
  note?: string;
  bad?: boolean;
}

/** Hours of use, marked against what buyers of the year are used to. */
export function lasting(design: PhoneDesign): Effect {
  const { hours, usual } = factsOf(design);
  const most = usual.hours * 2;
  return {
    label: 'Battery life',
    value: `${hours.toFixed(1)} h`,
    at: hours / most,
    mark: usual.hours / most,
    note: `Usual: ${usual.hours.toFixed(1)} h`,
    bad: hours < usual.hours * 0.72,
  };
}

/** What the choices below are doing to the phone, right now. */
export function Effects({ effects }: { effects: Effect[] }) {
  return (
    <dl className="parts-effects">
      {effects.map((e) => (
        <div key={e.label} data-bad={e.bad || undefined}>
          <dt>{e.label}</dt>
          <dd>
            <span className="figure">{e.value}</span>
            <i
              style={{ '--at': limit(e.at), '--mark': limit(e.mark ?? 0) } as CSSProperties}
              data-mark={e.mark !== undefined || undefined}
            />
            {e.note && <small>{e.note}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
const limit = (share: number) => Math.min(1, Math.max(0, share));

const palette = new Map(catalog.colours.map((c) => [c.name, c]));
/** A few colours that suit a part, led by the ones already on the phone. */
export function coloursFor(
  { back, frame }: Pick<PhoneDesign, 'back' | 'frame'>,
  names: string[],
): NamedColour[] {
  const own: NamedColour[] = [
    { name: 'Same as the back', hex: back.colour },
    { name: 'Same as the frame', hex: frame.colour },
  ];
  const seen = new Set<Hex>();
  return [...own, ...names.map((n) => palette.get(n)!)].filter(
    ({ hex }) => !seen.has(hex) && seen.add(hex),
  );
}

/** Reflections off the glass, as a share of the light that falls on it. */
const MIRROR: Record<string, number> = { clearCoat: 0.012, paperGlass: 0.024 };
const PLACES: [name: string, lux: number, tint: string][] = [
  ['Indoors', 400, '#e9dccb'],
  ['Overcast', 9000, '#d3dade'],
  ['Open shade', 26000, '#dce8ee'],
  ['Full sun', 100000, '#fff3d2'],
];
/** How many times brighter white is than the glare on the glass. */
export const contrastIn = (nits: number, lux: number, glass: string) => {
  const glare = (lux * (MIRROR[glass] ?? 0.045)) / Math.PI;
  return (nits + glare) / (glare + 0.5);
};
const readable = (contrast: number) =>
  contrast > 9
    ? 'Easy to read'
    : contrast > 4
      ? 'Readable'
      : contrast > 2
        ? 'Hard to read'
        : 'Lost in glare';

/** The same screen in four kinds of light. */
export function DaylightPicture({
  nits,
  glass,
  paper,
}: {
  nits: number;
  glass: string;
  paper: Parts<'display'>['display'];
}) {
  return (
    <ul className="parts-light">
      {PLACES.map(([name, lux, tint]) => {
        const contrast = contrastIn(nits, lux, glass);
        return (
          <li key={name} style={{ background: tint }}>
            <span
              style={{
                backgroundImage: `url(${paperUrl(paper.wallpaper, paper.wallpaperColour)})`,
              }}
            >
              <b className="figure">10:24</b>
              <i style={{ background: tint, opacity: Math.min(0.97, 1 / contrast) }} />
            </span>
            <strong>{name}</strong>
            <small>{readable(contrast)}</small>
          </li>
        );
      })}
    </ul>
  );
}
