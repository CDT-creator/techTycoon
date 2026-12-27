import { canvas, dice, type Paint, type Sheet, wash } from './sheet';

/** Pictures worked out point by point are kept as plain numbers and only coloured in again. */
const fields = new Map<string, Float32Array>();

function field(
  name: string,
  w: number,
  h: number,
  at: (x: number, y: number) => number,
): Float32Array {
  const key = `${name}:${w}x${h}`;
  let values = fields.get(key);
  if (!values) {
    values = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) values[y * w + x] = at(x / w, y / w);
    if (fields.size > 5) fields.delete(fields.keys().next().value!);
    fields.set(key, values);
  }
  return values;
}

/** Colours a field through a strip of shades and stretches it over the sheet. */
function develop(
  { c, w, h }: Sheet,
  across: number,
  shades: [number, string][],
  make: (w: number, h: number) => Float32Array,
) {
  const down = Math.round((across * h) / w);
  const values = make(across, down);
  const small = canvas(across, down);
  const strip = canvas(256, 1);
  const g = strip.createLinearGradient(0, 0, 256, 0);
  shades.forEach(([at, colour]) => g.addColorStop(at, colour));
  strip.fillStyle = g;
  strip.fillRect(0, 0, 256, 1);
  const map = strip.getImageData(0, 0, 256, 1).data;
  const image = small.createImageData(across, down);
  for (let i = 0; i < values.length; i++) {
    const from = Math.min(255, Math.max(0, Math.round(values[i]! * 255))) * 4;
    for (let k = 0; k < 4; k++) image.data[i * 4 + k] = map[from + k]!;
  }
  small.putImageData(image, 0, 0);
  c.imageSmoothingQuality = 'high';
  c.drawImage(small.canvas, 0, 0, w, h);
}

let lattice: Float32Array | null = null;

/** Smooth random hills and valleys between 0 and 1. */
function noise(x: number, y: number): number {
  if (!lattice) {
    const next = dice(3);
    lattice = Float32Array.from({ length: 4096 }, next);
  }
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j];
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  const at = (p: number, q: number) => lattice![(p & 63) + (q & 63) * 64]!;
  const top = at(i, j) * (1 - a) + at(i + 1, j) * a;
  const low = at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a;
  return top * (1 - b) + low * b;
}

const cloud = (x: number, y: number) =>
  noise(x, y) * 0.58 + noise(x * 2.1 + 5, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 9) * 0.14;

export const ink: Paint = (s) => {
  const { tone, light } = s;
  const b = Math.min(0.72, Math.max(0.46, light));
  // Clouds bent by other clouds curl the way ink does in still water.
  const curl = (x: number, y: number) => {
    const u = cloud(x * 1.7 + 3, y * 1.4);
    const v = cloud(x * 1.7, y * 1.4 + 7);
    const p = cloud(x * 2 + 3.4 * u, y * 1.6 + 3.4 * v);
    const q = cloud(x * 2 + 3 * v + 4, y * 1.6 + 3.2 * p);
    const threads = 1 - Math.abs(2 * noise(x * 5 + 6 * q, y * 3 + 6 * p) - 1);
    // Dense at the bottom, thinning out as it rises.
    return (q - 0.22) * 1.25 + 0.16 * (y / 2.1) + 0.13 * threads ** 3 - 0.05;
  };
  develop(
    s,
    240,
    [
      [0, tone(0.975, 0.14, 20)],
      [0.2, tone(0.95, 0.32, 24)],
      [0.36, tone(b + 0.17, 0.85, 26)],
      [0.5, tone(b + 0.02, 1.12, 6)],
      [0.68, tone(b - 0.14, 1.15, -14)],
      [0.86, tone(b - 0.3, 1.1, -32)],
      [1, tone(0.13, 0.9, -46)],
    ],
    (w, h) => field('ink', w, h, curl),
  );
};

export const lagoon: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.78, Math.max(0.5, light));
  // Bright threads where ripples focus the sun on the sea bed.
  const net = (x: number, y: number) => {
    const u = cloud(x * 2.2, y * 2.8);
    const v = cloud(x * 2.2 + 9, y * 2.8 + 4);
    const thread = (scale: number, shift: number) =>
      (1 - Math.abs(2 * noise(x * scale + 2.6 * u + shift, y * scale * 1.35 + 2.6 * v) - 1)) ** 7;
    return Math.min(1, 0.75 * thread(5.2, 0) + 0.6 * thread(8.6, 21) + 0.16 * u);
  };
  wash(
    s,
    [
      [0, tone(Math.min(0.93, b + 0.18), 0.7, 22)],
      [0.42, tone(b + 0.02, 1.05, 6)],
      [1, tone(b - 0.22, 1.12, -20)],
    ],
    [0.9, 0],
    [0.2, 1],
  );
  c.globalCompositeOperation = 'screen';
  develop(
    s,
    260,
    [
      [0, 'rgba(0,0,0,1)'],
      [0.35, tone(0.2, 0.8, 10)],
      [1, tone(0.62, 0.5, 24)],
    ],
    (fw, fh) => field('lagoon', fw, fh, net),
  );
  c.globalCompositeOperation = 'source-over';
  const shore = (shift: number) => {
    c.beginPath();
    c.moveTo(w * 1.1, h * 0.43 + shift);
    c.bezierCurveTo(
      w * 0.84,
      h * 0.37 + shift,
      w * 0.86,
      h * 0.25 + shift,
      w * 0.62 - shift * 0.4,
      h * 0.2 + shift,
    );
    c.bezierCurveTo(
      w * 0.42 - shift * 0.5,
      h * 0.16 + shift,
      w * 0.42 - shift,
      h * 0.06 + shift * 0.6,
      w * 0.2 - shift,
      -h * 0.05,
    );
    c.lineTo(w * 1.1, -h * 0.05);
    c.closePath();
  };
  for (const [shift, alpha] of [
    [0.075, 0.2],
    [0.05, 0.24],
    [0.026, 0.3],
  ] as const) {
    c.fillStyle = tone(0.95, 0.35, 18, alpha);
    shore(h * shift);
    c.fill();
  }
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineWidth = w * 0.014;
  shore(h * 0.012);
  c.stroke();
  const sand = c.createLinearGradient(w, 0, w * 0.4, h * 0.3);
  sand.addColorStop(0, '#f6ead6');
  sand.addColorStop(1, '#e9d3b2');
  c.fillStyle = sand;
  shore(0);
  c.fill();
};
