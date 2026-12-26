import type { BoxPattern } from '../../design/types';
import { random } from '../grain';
import { tileNoise } from './noise';

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

/** Each fills a face of w by h centimetres with the current ink. */
export const patterns: Record<BoxPattern, Draw> = {
  none: () => undefined,

  // Stripes that swell from hairlines at the top to solid bars at the bottom.
  lines: (c, w, h) => {
    const pitch = 0.42;
    for (let y = pitch / 2; y < h; y += pitch) {
      const thick = pitch * (0.06 + 0.8 * (y / h) ** 1.4);
      c.fillRect(0, y - thick / 2, w, thick);
    }
  },

  // A halftone: dots on a diagonal grid, growing towards one corner.
  dots: (c, w, h) => {
    const pitch = 0.62;
    const far = Math.hypot(w, h);
    c.beginPath();
    for (let row = 0; row * pitch * 0.5 < h + pitch; row++)
      for (let x = row % 2 ? pitch / 2 : 0; x < w + pitch; x += pitch) {
        const y = row * pitch * 0.5;
        const r = pitch * (0.05 + 0.4 * (Math.hypot(x, h - y) / far) ** 1.2);
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, Math.PI * 2);
      }
    c.fill();
  },

  waves: (c, w, h) => {
    const pitch = 0.5;
    for (let y = -1; y < h + 1; y += pitch) {
      const swing = 0.28 + 0.75 * Math.sin((y / h) * Math.PI) ** 2;
      c.lineWidth = 0.08 + 0.14 * (0.5 + 0.5 * Math.sin(y * 0.7));
      c.beginPath();
      for (let x = -0.2; x <= w + 0.2; x += 0.15) {
        const at = y + swing * Math.sin(x * 0.95 + y * 0.36) + 0.12 * Math.sin(x * 2.3 - y);
        if (x < 0) c.moveTo(x, at);
        else c.lineTo(x, at);
      }
      c.stroke();
    }
  },

  // A quilt of quarter circles, triangles and bars.
  blocks: (c, w, h) => {
    const next = random(11);
    const across = 3;
    const size = w / across;
    for (let row = 0; row * size < h; row++)
      for (let col = 0; col < across; col++) {
        c.save();
        c.translate((col + 0.5) * size, (row + 0.5) * size);
        c.rotate(Math.floor(next() * 4) * (Math.PI / 2));
        blockShapes[Math.floor(next() * blockShapes.length)]!(c, size / 2 + 0.005);
        c.restore();
      }
  },

  rays: (c, w, h) => {
    const count = 30;
    const far = Math.hypot(w, h);
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const b = a + (Math.PI / count) * 1.02;
      c.moveTo(w / 2, h / 2);
      c.lineTo(w / 2 + Math.cos(a) * far, h / 2 + Math.sin(a) * far);
      c.lineTo(w / 2 + Math.cos(b) * far, h / 2 + Math.sin(b) * far);
    }
    c.fill();
  },

  contour: (c, w, h) => {
    const low = tileNoise(4, 31);
    const high = tileNoise(9, 32);
    const land = (x: number, y: number) =>
      low(x / 24 + 0.1, y / 24) * 0.85 + high(x / 24, y / 24 + 0.3) * 0.15;
    for (let i = 0; i < 15; i++) {
      c.lineWidth = i % 5 === 0 ? 0.1 : 0.045;
      isoline(c, land, w, h, 0.16 + i * 0.045);
    }
  },
};

const blockShapes: ((c: CanvasRenderingContext2D, r: number) => void)[] = [
  (c, r) => {
    c.beginPath();
    c.moveTo(-r, -r);
    c.arc(-r, -r, r * 2, 0, Math.PI / 2);
    c.fill();
  },
  (c, r) => {
    c.beginPath();
    c.moveTo(-r, -r);
    c.lineTo(r, -r);
    c.lineTo(-r, r);
    c.fill();
  },
  (c, r) => c.fillRect(-r, -r, r, r * 2),
  (c, r) => {
    c.beginPath();
    c.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    c.fill();
  },
  (c, r) => {
    c.beginPath();
    c.arc(-r, 0, r, -Math.PI / 2, Math.PI / 2);
    c.arc(0, 0, r, Math.PI / 2, -Math.PI / 2, true);
    c.fill();
  },
];

/** Traces one height of a landscape, cell by cell. */
function isoline(
  c: CanvasRenderingContext2D,
  land: (x: number, y: number) => number,
  w: number,
  h: number,
  level: number,
) {
  const step = 0.2;
  c.beginPath();
  for (let y = 0; y < h; y += step)
    for (let x = 0; x < w; x += step) {
      const corners = [
        [x, y, land(x, y)],
        [x + step, y, land(x + step, y)],
        [x + step, y + step, land(x + step, y + step)],
        [x, y + step, land(x, y + step)],
      ] as const;
      const cuts: [number, number][] = [];
      corners.forEach((a, i) => {
        const b = corners[(i + 1) % 4]!;
        if (a[2] > level === b[2] > level) return;
        const t = (level - a[2]) / (b[2] - a[2]);
        cuts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      });
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        c.moveTo(...cuts[i]!);
        c.lineTo(...cuts[i + 1]!);
      }
    }
  c.stroke();
}
