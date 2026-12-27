import { Color } from 'three';
import type { Hex, Wallpaper } from '../../design/types';

// ---------------------------------------------------------------------------
// Colour
// ---------------------------------------------------------------------------

/**
 * Shades of one colour with even steps in brightness, whatever the hue.
 * `light` runs from 0 to 1 and `strength` multiplies how vivid it is. `turn`
 * moves the hue in degrees: up towards the nearest sunny hue, down towards the
 * nearest dusky one, which is how light and shade look outdoors.
 */
export type Tone = (light: number, strength?: number, turn?: number, alpha?: number) => string;

const encode = (v: number) => {
  const c = Math.min(1, Math.max(0, v));
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
};

/** OKLab to screen colours, by Björn Ottosson's published matrices. */
function toRgb(l: number, chroma: number, hue: number): [number, number, number] {
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ];
}

export function tonesOf(colour: Hex): { tone: Tone; light: number } {
  const { r, g, b } = new Color(colour);
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const light = 0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z;
  const u = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z;
  const v = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z;
  const chroma = Math.hypot(u, v);
  const hue = Math.atan2(v, u);
  const degrees = ((hue * 180) / Math.PI + 360) % 360;
  const sunny = degrees > 105 && degrees < 290 ? -1 : 1;
  const tone: Tone = (l, strength = 1, turn = 0, alpha = 1) => {
    // Very light and very dark shades cannot be vivid; ease off before they clip.
    let c = chroma * strength * Math.min(1, 4.2 * l * (1.06 - l) * 1.1);
    const at = hue + (sunny * turn * Math.PI) / 180;
    let rgb = toRgb(l, c, at);
    for (let i = 0; i < 12 && rgb.some((p) => p < -0.004 || p > 1.004); i++)
      rgb = toRgb(l, (c *= 0.88), at);
    return `rgba(${rgb.map(encode).join(',')},${alpha})`;
  };
  return { tone, light };
}

/** The same numbers every time, so a wallpaper never changes on its own. */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Wallpapers
// ---------------------------------------------------------------------------

/** Something to paint on. */
export function canvas(width: number, height: number): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element.getContext('2d')!;
}

export interface Sheet {
  c: CanvasRenderingContext2D;
  w: number;
  h: number;
  tone: Tone;
  /** Brightness of the colour that was picked. */
  light: number;
}
type Paint = (s: Sheet) => void;

function wash({ c, w, h }: Sheet, stops: [number, string][], from = [0, 0], to = [0, 1]) {
  const g = c.createLinearGradient(from[0]! * w, from[1]! * h, to[0]! * w, to[1]! * h);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

function glow({ c }: Sheet, x: number, y: number, r: number, stops: [number, string][]) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

const plain: Paint = (s) => {
  const { tone, light } = s;
  wash(s, [
    [0, tone(light + 0.035, 0.96, 3)],
    [0.55, tone(light)],
    [1, tone(light - 0.045, 1.04, -4)],
  ]);
};

const dunes: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.78, Math.max(0.42, light));
  const horizon = h * 0.5;
  wash(s, [
    [0, tone(b + 0.04, 0.72, -26)],
    [0.3, tone(b + 0.12, 0.72, -8)],
    [0.5, tone(Math.min(0.94, b + 0.22), 0.6, 18)],
  ]);
  const sun = { x: w * 0.69, y: horizon - w * 0.16, r: w * 0.125 };
  glow(s, sun.x, sun.y, w * 0.75, [
    [0, tone(0.97, 0.45, 26, 0.75)],
    [0.3, tone(0.93, 0.6, 22, 0.32)],
    [1, tone(0.9, 0.6, 20, 0)],
  ]);
  c.fillStyle = tone(0.975, 0.3, 28);
  c.beginPath();
  c.arc(sun.x, sun.y, sun.r, 0, 7);
  c.fill();

  // Each ridge leans to one side: a long slope in the light and a short one in shadow.
  const layers = 6;
  for (let i = 0; i < layers; i++) {
    const near = i / (layers - 1);
    const y0 = horizon + h * (0.02 + 0.42 * near ** 1.25);
    const tall = h * (0.018 + 0.085 * near);
    const crest = w * [0.3, 0.74, 0.22, 0.86, 0.4, 0.7][i]!;
    const l = b + 0.13 - 0.36 * near;
    const lit = c.createLinearGradient(0, y0 - tall, 0, y0 + h * 0.24);
    lit.addColorStop(0, tone(l + 0.09, 0.98, 12 - 18 * near));
    lit.addColorStop(1, tone(l - 0.06, 1.05, 4 - 18 * near));
    c.fillStyle = lit;
    const foot = Math.min(w * 1.15, crest + w * 0.62);
    const ridge = () => {
      c.moveTo(-w * 0.05, y0 + tall * 0.55);
      c.bezierCurveTo(
        crest * 0.35,
        y0 + tall * 0.5,
        crest * 0.72,
        y0 - tall * 0.72,
        crest,
        y0 - tall,
      );
      c.bezierCurveTo(
        crest + w * 0.12,
        y0 - tall * 0.7,
        foot - w * 0.24,
        y0 + tall * 0.62,
        foot,
        y0 + tall * 0.5,
      );
      c.bezierCurveTo(foot + w * 0.2, y0 + tall * 0.4, w * 1.05, y0 + tall * 0.1, w * 1.1, y0);
    };
    c.beginPath();
    ridge();
    c.lineTo(w * 1.1, h);
    c.lineTo(-w * 0.05, h);
    c.fill();

    const shade = c.createLinearGradient(crest - w * 0.12, 0, foot, 0);
    shade.addColorStop(0, tone(l - 0.13, 1.08, -14, 0.95));
    shade.addColorStop(0.45, tone(l - 0.08, 1.08, -10, 0.75));
    shade.addColorStop(1, tone(l - 0.04, 1.05, -6, 0));
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(crest, y0 - tall);
    c.bezierCurveTo(
      crest + w * 0.12,
      y0 - tall * 0.7,
      foot - w * 0.24,
      y0 + tall * 0.62,
      foot,
      y0 + tall * 0.5,
    );
    c.bezierCurveTo(
      foot - w * 0.1,
      y0 + tall * 1.7,
      crest + w * 0.02,
      y0 + tall * 2.3,
      crest - w * 0.16,
      y0 + tall * 3.1,
    );
    c.bezierCurveTo(
      crest + w * 0.07,
      y0 + tall * 1.4,
      crest - w * 0.05,
      y0 + tall * 0.1,
      crest,
      y0 - tall,
    );
    c.fill();
  }
};

const ribbon: Paint = (s) => {
  const { c, w, h, tone } = s;
  wash(s, [
    [0, tone(0.17, 0.6, -24)],
    [1, tone(0.07, 0.45, -34)],
  ]);
  glow(s, w * 0.62, h * 0.55, w * 1.1, [
    [0, tone(0.4, 0.8, -14, 0.6)],
    [1, tone(0.2, 0.7, -24, 0)],
  ]);
  c.translate(w / 2, h / 2);
  c.rotate(-0.36);
  // A sheet of silk made of threads. Each sways a little later than the one
  // before, so the sheet folds over itself wherever they bunch together.
  const long = Math.hypot(w, h) * 1.1;
  const threads = 170;
  const steps = 26;
  const sway = (t: number, k: number) => t * 7.6 + 2.2 + k * 2.3 + 0.6 * Math.sin(t * 5 + 1);
  const x = (t: number, k: number) =>
    w * (0.3 * Math.sin(sway(t, k)) + (k - 0.5) * 0.3 + 0.16 * Math.sin(t * 5.2 + 0.4));
  for (let i = 0; i < threads; i++) {
    const k = i / threads;
    const g = c.createLinearGradient(0, -long / 2, 0, long / 2);
    for (let j = 0; j <= 16; j++) {
      const t = j / 16;
      const facing = Math.cos(sway(t, k));
      const lit = Math.abs(Math.cos(sway(t, k) - 0.55));
      const l = facing > 0 ? 0.36 + 0.5 * lit ** 2.4 : 0.24 + 0.4 * lit ** 2;
      g.addColorStop(
        t,
        tone(Math.min(0.94, l), facing > 0 ? 1.05 : 1.2, facing > 0 ? 26 * lit - 6 : -26),
      );
    }
    c.fillStyle = g;
    c.beginPath();
    for (let j = 0; j <= steps; j++) c.lineTo(x(j / steps, k), long * (j / steps - 0.5));
    for (let j = steps; j >= 0; j--)
      c.lineTo(x(j / steps, k + 1.6 / threads), long * (j / steps - 0.5));
    c.fill();
  }
};

const bloom: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.76, Math.max(0.5, light));
  wash(s, [
    [0, tone(b - 0.1, 0.95, -26)],
    [0.5, tone(b + 0.06, 0.85, -10)],
    [1, tone(b + 0.12, 0.7, 14)],
  ]);
  glow(s, w * 0.5, h * 0.9, w * 1.15, [
    [0, tone(0.95, 0.5, 24, 0.85)],
    [1, tone(0.9, 0.5, 20, 0)],
  ]);
  const cx = w * 0.5;
  const cy = h * 1.04;
  const long = Math.min(h * 0.6, w * 1.18);
  c.shadowColor = tone(0.22, 0.8, -14, 0.34);
  const rings = [
    { count: 6, reach: 1, wide: 0.34, shift: 0 },
    { count: 7, reach: 0.83, wide: 0.27, shift: 0 },
    { count: 6, reach: 0.62, wide: 0.21, shift: 0 },
    { count: 5, reach: 0.42, wide: 0.15, shift: 0 },
  ];
  rings.forEach(({ count, reach, wide, shift }, ring) => {
    const order = Array.from({ length: count + 1 }, (_, i) => (i + shift) / count - 0.5).sort(
      (p, q) => Math.abs(q) - Math.abs(p),
    );
    for (const at of order) {
      const length = long * reach * (1 - 0.16 * Math.abs(at));
      const half = long * wide;
      c.save();
      c.translate(cx, cy);
      c.rotate(at * Math.PI * 1.04);
      c.shadowBlur = w * 0.05;
      c.shadowOffsetY = -w * 0.008;
      const g = c.createLinearGradient(0, 0, 0, -length);
      const l = b + 0.13 - ring * 0.02;
      g.addColorStop(0, tone(b - 0.24, 1.15, -18));
      g.addColorStop(0.45, tone(l - 0.09, 1.1, -6 + ring * 7));
      g.addColorStop(1, tone(Math.min(0.94, l + 0.1), 0.75, 10 + ring * 8));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-half * 0.6, -length * 0.3, -half * 1.15, -length * 0.82, 0, -length);
      c.bezierCurveTo(half * 1.15, -length * 0.82, half * 0.6, -length * 0.3, 0, 0);
      c.fill();
      c.shadowColor = 'transparent';
      // Half of every petal turns away from the light.
      const fold = c.createLinearGradient(0, 0, half * 0.8, 0);
      fold.addColorStop(0, tone(b - 0.12, 1.1, -14, 0.34));
      fold.addColorStop(1, tone(b, 1, -10, 0));
      c.fillStyle = fold;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(half * 0.1, -length * 0.5, 0, -length);
      c.bezierCurveTo(half * 1.15, -length * 0.82, half * 0.6, -length * 0.3, 0, 0);
      c.fill();
      c.restore();
    }
  });
};

const orbit: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  wash(s, [
    [0, tone(0.1, 0.45, -24)],
    [1, tone(0.045, 0.35, -30)],
  ]);
  const cx = w * 0.47;
  const cy = h * 0.63;
  const r = Math.min(w * 0.34, h * 0.25);
  const next = dice(7);
  for (let i = 0; i < 130; i++) {
    c.fillStyle = `rgba(255,255,255,${0.12 + 0.6 * next() ** 3})`;
    c.beginPath();
    c.arc(next() * w, next() * h, w * (0.0012 + 0.0022 * next() ** 2), 0, 7);
    c.fill();
  }
  glow(s, cx - r * 0.3, cy - r * 0.3, r * 2.5, [
    [0, tone(0.5, 0.9, 0, 0.4)],
    [0.45, tone(0.4, 0.9, -8, 0.14)],
    [1, tone(0.3, 0.8, -12, 0)],
  ]);
  const tilt = -0.42;
  const ellipse = (rx: number, from: number, to: number) => {
    c.beginPath();
    c.ellipse(cx, cy, rx, rx * 0.27, tilt, from, to);
    c.stroke();
  };
  const ringSet = (from: number, to: number) => {
    for (let i = 0; i < 44; i++) {
      const k = i / 43;
      const gapped = k > 0.52 && k < 0.6;
      c.lineWidth = r * 0.02;
      c.strokeStyle = tone(
        0.88 - 0.25 * Math.abs(k - 0.35),
        0.5,
        22 - 30 * k,
        gapped ? 0.05 : 0.22 + 0.42 * Math.abs(Math.sin(k * 19)) * (1 - k * 0.5),
      );
      ellipse(r * (1.34 + 0.72 * k), from, to);
    }
  };
  ringSet(Math.PI, Math.PI * 2);
  // Planet: bands first, then light from the upper left and a thin bright edge.
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, 7);
  c.clip();
  const b = Math.min(0.74, Math.max(0.5, light));
  c.fillStyle = tone(b, 1.05);
  c.fillRect(cx - r, cy - r, r * 2, r * 2);
  c.translate(cx, cy);
  c.rotate(tilt);
  for (let i = 0; i < 15; i++) {
    const y = r * (-1 + i * 0.14 + 0.05 * next());
    c.fillStyle = tone(b + 0.16 * (next() - 0.5), 1, 26 * (next() - 0.5), 0.55);
    c.beginPath();
    c.ellipse(0, y, r * 1.15, r * (0.03 + 0.06 * next()), 0, 0, 7);
    c.fill();
  }
  c.rotate(-tilt);
  const shade = c.createRadialGradient(
    -r * 0.5,
    -r * 0.55,
    r * 0.05,
    -r * 0.28,
    -r * 0.3,
    r * 1.45,
  );
  shade.addColorStop(0, tone(0.97, 0.4, 14, 0.62));
  shade.addColorStop(0.35, tone(0.8, 0.6, 6, 0.06));
  shade.addColorStop(0.68, tone(0.12, 0.8, -20, 0.66));
  shade.addColorStop(1, tone(0.04, 0.5, -24, 0.97));
  c.fillStyle = shade;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
  ringSet(0, Math.PI);
  const moon = { x: w * 0.8, y: h * 0.4, r: r * 0.13 };
  const m = c.createRadialGradient(
    moon.x - moon.r * 0.5,
    moon.y - moon.r * 0.5,
    0,
    moon.x,
    moon.y,
    moon.r * 1.2,
  );
  m.addColorStop(0, tone(0.95, 0.25, 20));
  m.addColorStop(0.6, tone(0.62, 0.5, 6));
  m.addColorStop(1, tone(0.14, 0.5, -14));
  c.fillStyle = m;
  c.beginPath();
  c.arc(moon.x, moon.y, moon.r, 0, 7);
  c.fill();
};

const paper: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.8, Math.max(0.48, light));
  wash(s, [
    [0, tone(b - 0.26, 1.1, -26)],
    [1, tone(b - 0.34, 1.1, -34)],
  ]);
  const layers = 7;
  const big = Math.hypot(w, h) * 0.6;
  for (let i = 0; i < layers; i++) {
    const k = i / (layers - 1);
    // A sheet with a soft-edged hole, each larger than the one beneath.
    c.beginPath();
    c.rect(-w * 0.2, -h * 0.2, w * 1.4, h * 1.4);
    const cx = w * (0.62 - 0.1 * k);
    const cy = h * (0.6 - 0.05 * k);
    const r = w * 0.14 + big * 0.92 * k ** 1.08;
    const steps = 72;
    for (let j = steps; j >= 0; j--) {
      const a = (j / steps) * Math.PI * 2;
      const wave =
        1 +
        0.13 * Math.sin(3 * a + i * 0.9) +
        0.07 * Math.sin(5 * a - i * 1.3) +
        0.03 * Math.sin(2 * a + i);
      const x = cx + Math.cos(a) * r * wave * 0.82;
      const y = cy + Math.sin(a) * r * wave;
      if (j === steps) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
    c.shadowColor = tone(0.14, 0.8, -30, 0.55);
    c.shadowBlur = w * 0.055;
    c.shadowOffsetX = w * 0.012;
    c.shadowOffsetY = w * 0.022;
    const l = b - 0.2 + 0.34 * k;
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, tone(Math.min(0.95, l + 0.03), 1.05 - 0.45 * k, -20 + 42 * k));
    g.addColorStop(1, tone(Math.min(0.92, l - 0.03), 1.1 - 0.45 * k, -26 + 42 * k));
    c.fillStyle = g;
    c.fill('evenodd');
  }
  c.shadowColor = 'transparent';
};

const peaks: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.72, Math.max(0.44, light));
  wash(s, [
    [0, tone(b + 0.02, 0.8, -20)],
    [0.34, tone(b + 0.18, 0.7, 2)],
    [0.62, tone(Math.min(0.95, b + 0.3), 0.45, 30)],
  ]);
  c.fillStyle = tone(0.98, 0.2, 30);
  c.beginPath();
  c.arc(w * 0.3, h * 0.36, w * 0.09, 0, 7);
  c.fill();
  glow(s, w * 0.3, h * 0.36, w * 0.5, [
    [0, tone(0.97, 0.4, 28, 0.5)],
    [1, tone(0.95, 0.4, 28, 0)],
  ]);
  const next = dice(23);
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const near = i / (layers - 1);
    const base = h * (0.6 + 0.3 * near);
    const l = b + 0.17 - 0.42 * near;
    const count = [4, 3, 3, 4, 5][i]!;
    const tops = Array.from({ length: count }, (_, k) => ({
      x: w * ((k + 0.2 + 0.6 * next()) / count),
      y: base - h * (0.07 + 0.11 * next()) * (1.25 - 0.5 * near),
      half: (w / count) * (0.85 + 0.35 * next()),
    }))
      .sort((p, q) => p.y - q.y)
      .reverse();
    for (const t of tops) {
      const foot = base + h * 0.05;
      const fall = foot - t.y;
      const side = (dir: number) => {
        c.moveTo(t.x, t.y);
        for (let k = 1; k <= 5; k++)
          c.lineTo(
            t.x + dir * t.half * (k / 5) * (1 + 0.1 * (next() - 0.5)),
            t.y + fall * (k / 5 + 0.05 * (next() - 0.5)),
          );
      };
      // Lit face, then the shaded face with a jagged edge down the middle.
      c.fillStyle = tone(l + 0.05, 0.9, 6 - 24 * near);
      c.beginPath();
      side(-1);
      c.lineTo(t.x + t.half, foot);
      c.lineTo(t.x, t.y);
      c.fill();
      c.fillStyle = tone(l - 0.075, 1, -4 - 24 * near);
      c.beginPath();
      side(1);
      for (let k = 4; k >= 1; k--)
        c.lineTo(
          t.x + t.half * (0.1 + (k % 2 ? 0.16 : -0.1)) * (k / 4),
          t.y + fall * (k / 5) * 1.05,
        );
      c.closePath();
      c.fill();
      if (i < 3) {
        c.fillStyle = tone(0.97, 0.18, 20, 0.92 - 0.2 * i);
        c.beginPath();
        const cap = fall * 0.26;
        const slope = t.half / fall;
        c.moveTo(t.x, t.y);
        c.lineTo(t.x - cap * slope, t.y + cap);
        c.lineTo(t.x - cap * slope * 0.45, t.y + cap * 0.8);
        c.lineTo(t.x - cap * slope * 0.1, t.y + cap * 1.25);
        c.lineTo(t.x + cap * slope * 0.35, t.y + cap * 0.75);
        c.lineTo(t.x + cap * slope * 0.9, t.y + cap * 0.98);
        c.fill();
      }
    }
    c.fillStyle = tone(l - 0.02, 0.95, -24 * near);
    c.fillRect(0, base + h * 0.045, w, h);
    // Mist settles in the valley in front of each range.
    const mist = c.createLinearGradient(0, base - h * 0.05, 0, base + h * 0.09);
    mist.addColorStop(0, tone(b + 0.26, 0.5, 14, 0));
    mist.addColorStop(1, tone(b + 0.26 - 0.3 * near, 0.6, 10 - 16 * near, 0.5));
    c.fillStyle = mist;
    c.fillRect(0, base - h * 0.05, w, h);
  }
  c.fillStyle = tone(b - 0.34, 0.9, -28);
  for (let i = 0; i < 34; i++) {
    const x = (w * (i + next())) / 33;
    const tall = h * (0.03 + 0.045 * next());
    const y = h * (0.975 + 0.02 * next());
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const at = y - tall * (0.22 * k);
      const half = tall * (0.21 - 0.042 * k);
      c.moveTo(x - half, at);
      c.lineTo(x, at - tall * 0.4);
      c.lineTo(x + half, at);
    }
    c.fill();
  }
  c.fillRect(0, h * 0.97, w, h);
};

const prism: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.74, Math.max(0.52, light));
  // Two fans of light from opposite corners. Where they cross, they cut facets.
  const reach = Math.hypot(w, h) * 1.2;
  const fan = (
    x: number,
    y: number,
    from: number,
    to: number,
    bands: number,
    paint: (k: number, i: number) => string | CanvasGradient,
  ) => {
    for (let i = 0; i < bands; i++) {
      const [a0, a1] = [
        from + ((to - from) * i) / bands,
        from + ((to - from) * (i + 1.02)) / bands,
      ];
      c.fillStyle = paint(i / (bands - 1), i);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a0) * reach, y + Math.sin(a0) * reach);
      c.lineTo(x + Math.cos(a1) * reach, y + Math.sin(a1) * reach);
      c.fill();
    }
  };
  const [x0, y0] = [-w * 0.12, h * 1.03];
  fan(x0, y0, -Math.PI / 2 - 0.02, 0.02, 11, (k) => {
    const g = c.createRadialGradient(x0, y0, h * 0.05, x0, y0, reach * 0.92);
    const turn = 62 - 128 * k;
    const l = b + 0.12 - 0.2 * k;
    g.addColorStop(0, tone(0.97, 0.3, turn));
    g.addColorStop(0.3, tone(Math.min(0.93, l + 0.12), 1, turn));
    g.addColorStop(0.72, tone(l, 1.2, turn));
    g.addColorStop(1, tone(l - 0.2, 1.2, turn - 12));
    return g;
  });
  const [x1, y1] = [w * 1.25, -h * 0.08];
  c.globalCompositeOperation = 'soft-light';
  fan(x1, y1, Math.PI * 0.46, Math.PI * 1.02, 9, (_k, i) =>
    i % 2 ? 'rgba(255,255,255,0.62)' : 'rgba(0,0,0,0.34)',
  );
  c.globalCompositeOperation = 'screen';
  fan(x1, y1, Math.PI * 0.46, Math.PI * 1.02, 9, (k, i) => {
    const g = c.createRadialGradient(x1, y1, 0, x1, y1, reach * 0.8);
    g.addColorStop(0, tone(0.9, 0.5, 60 * k - 20, i % 2 ? 0.5 : 0.12));
    g.addColorStop(1, tone(0.5, 0.8, 60 * k - 20, 0));
    return g;
  });
};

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

const ink: Paint = (s) => {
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

const lagoon: Paint = (s) => {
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

const grid: Paint = (s) => {
  const { c, w, h, tone, light } = s;
  const b = Math.min(0.76, Math.max(0.4, light));
  c.fillStyle = tone(b - 0.05, 1);
  c.fillRect(0, 0, w, h);
  const across = 5;
  const size = w / across;
  const down = Math.ceil(h / size);
  const next = dice(41);
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++) {
      const x = i * size;
      const y = j * size;
      const shift = (next() - 0.5) * 0.17;
      const l = b + shift;
      const turn = shift * 130 + (next() - 0.5) * 12;
      c.fillStyle = tone(l, 1, turn);
      c.fillRect(x, y, size + 1, size + 1);
      const kind = next();
      if (kind < 0.62) {
        // A quarter or half circle in one of the corners.
        const corner = Math.floor(next() * 4);
        const cx = x + (corner % 2) * size;
        const cy = y + Math.floor(corner / 2) * size;
        c.save();
        c.beginPath();
        c.rect(x, y, size + 0.5, size + 0.5);
        c.clip();
        const step = next() > 0.45 ? 0.12 : -0.13;
        c.fillStyle = tone(l + step, 0.95, turn + step * 130);
        c.beginPath();
        c.arc(cx, cy, size, 0, 7);
        c.fill();
        if (kind < 0.24) {
          c.fillStyle = tone(l - 0.02, 1, turn - 14);
          c.beginPath();
          c.arc(cx, cy, size * 0.5, 0, 7);
          c.fill();
        }
        c.restore();
      }
    }
  wash(s, [
    [0, 'rgba(255,255,255,0.1)'],
    [0.5, 'rgba(255,255,255,0)'],
    [1, 'rgba(0,0,0,0.16)'],
  ]);
};

const halo: Paint = (s) => {
  const { c, w, h, tone } = s;
  wash(s, [
    [0, tone(0.07, 0.5, -20)],
    [1, tone(0.13, 0.7, -10)],
  ]);
  const cx = w / 2;
  const cy = h * 0.52;
  const r = Math.min(w * 0.36, h * 0.27);
  glow(s, cx, cy, r * 2.6, [
    [0, tone(0.2, 0.9, 0, 0.35)],
    [0.385, tone(0.5, 1, 0, 0.55)],
    [0.6, tone(0.35, 1, -10, 0.2)],
    [1, tone(0.2, 1, -14, 0)],
  ]);
  c.globalCompositeOperation = 'lighter';
  const arcs = 180;
  for (const [width, alpha, l] of [
    [0.34, 0.05, 0.6],
    [0.2, 0.08, 0.62],
    [0.11, 0.16, 0.68],
    [0.05, 0.5, 0.78],
    [0.02, 0.9, 0.94],
  ] as const) {
    c.lineWidth = r * width;
    for (let i = 0; i < arcs; i++) {
      const a = (i / arcs) * Math.PI * 2;
      const lit = 0.5 + 0.5 * Math.sin(a * 1 - 2.2);
      c.strokeStyle = tone(l, 1 - lit * 0.45, 34 * Math.sin(a + 0.6), alpha * (0.28 + 0.72 * lit));
      c.beginPath();
      c.arc(cx, cy, r, a, a + (Math.PI * 2) / arcs + 0.002);
      c.stroke();
    }
  }
  c.globalCompositeOperation = 'source-over';
};

const paints: Record<Wallpaper, Paint> = {
  ribbon,
  dunes,
  bloom,
  orbit,
  paper,
  peaks,
  prism,
  ink,
  lagoon,
  grid,
  halo,
  plain,
};

/** Paints a wallpaper on a canvas of any size. Menus use it for their thumbnails. */
export function paintWallpaper(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  wallpaper: Wallpaper,
  colour: Hex,
) {
  c.save();
  paints[wallpaper]({ c, w, h, ...tonesOf(colour) });
  c.restore();
}
