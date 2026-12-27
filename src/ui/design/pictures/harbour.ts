import { area, block, oval, type Pen, shape, stroke, upright } from './brushes';
import { dice } from './painted';

/** Turns a colour and a distance, 0 near to 1 far, into something to paint with. */
type Ink = (colour: string, distance: number) => string;

/**
 * A harbour in the evening. A normal lens sees 100 across, with 0, 0 in the middle
 * and y pointing down, so one unit is about a metre at the lighthouse. There is
 * something to find at every zoom.
 */
export function paintHarbour(c: Pen, ink: Ink, plain: boolean) {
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
