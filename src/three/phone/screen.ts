import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  SRGBColorSpace,
} from 'three';
import { catalog, pick } from '../../design/catalog';
import { frontLayout, notchEdge, screenBox } from '../../design/layout';
import type { Hex, PhoneDesign, Wallpaper } from '../../design/types';
import { surface } from '../surface';
import {
  assemble,
  box,
  glassParts,
  loft,
  moved,
  paintAgainWithFont,
  part,
  solidParts,
} from './camera';
import { frontCamera, sensor } from './details';
import { type BodyShape, insetAt } from './shape';

// ---------------------------------------------------------------------------
// Colour
// ---------------------------------------------------------------------------

/**
 * Shades of one colour with even steps in brightness, whatever the hue.
 * `light` runs from 0 to 1 and `strength` multiplies how vivid it is. `turn`
 * moves the hue in degrees: up towards the nearest sunny hue, down towards the
 * nearest dusky one, which is how light and shade look outdoors.
 */
type Tone = (light: number, strength?: number, turn?: number, alpha?: number) => string;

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

function tonesOf(colour: Hex): { tone: Tone; light: number } {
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

interface Sheet {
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

// ---------------------------------------------------------------------------
// Lock screen
// ---------------------------------------------------------------------------

const FONT = '"Instrument Sans Variable", system-ui, sans-serif';
const HOUR = '10';
const MINUTE = '24';
const DATE = 'Thursday 9 April';

interface Face extends Sheet {
  /** One hundredth of the width. */
  u: number;
  design: PhoneDesign;
  /** True when the top of the wallpaper is too light for white text. */
  bright: boolean;
  /** Text colour that shows on it. */
  ink: (alpha?: number) => string;
}

function text(
  f: Face,
  words: string,
  x: number,
  y: number,
  size: number,
  weight: number,
  colour: string | CanvasGradient,
  align: CanvasTextAlign = 'center',
) {
  f.c.font = `${weight} ${size}px ${FONT}`;
  f.c.textAlign = align;
  f.c.textBaseline = 'alphabetic';
  f.c.fillStyle = colour;
  f.c.fillText(words, x, y);
}

function rounded(
  { c }: Sheet,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

/** Signal, name of the network and battery along the top. */
function statusBar(f: Face, y: number, size: number, edge: number, colour: string, flat: boolean) {
  const { c, w, design } = f;
  const { cutout } = design.display;
  const left = cutout === 'punchLeft' ? w * 0.2 : edge;
  const right = w - (cutout === 'punchRight' ? w * 0.2 : edge);
  c.fillStyle = colour;
  const bar = size * 0.2;
  const signal = flat ? right - size * 3.2 : left;
  for (let i = 0; i < 4; i++) {
    const tall = size * (0.28 + 0.18 * i);
    c.beginPath();
    c.roundRect(signal + i * bar * 1.55, y - tall, bar, tall, bar * 0.35);
    c.fill();
  }
  text(
    f,
    flat ? `${HOUR}:${MINUTE}` : 'Northline',
    flat ? left : left + size * 1.7,
    y,
    size,
    flat ? 600 : 500,
    colour,
    'left',
  );
  const [bw, bh] = [size * 1.35, size * 0.66];
  c.lineWidth = Math.max(1, size * 0.07);
  c.strokeStyle = colour;
  c.globalAlpha = 0.55;
  c.beginPath();
  c.roundRect(right - bw - size * 0.14, y - bh, bw, bh, bh * 0.28);
  c.stroke();
  c.globalAlpha = 1;
  c.beginPath();
  c.roundRect(
    right - bw - size * 0.14 + size * 0.13,
    y - bh + size * 0.13,
    (bw - size * 0.26) * 0.8,
    bh - size * 0.26,
    bh * 0.14,
  );
  c.roundRect(right - size * 0.09, y - bh * 0.68, size * 0.09, bh * 0.36, size * 0.04);
  c.fill();
}

/** Hairline figures, drawn as strokes because the typeface has no weight this light. */
function thinClock(f: Face, x: number, y: number, size: number, colour: string) {
  const { c } = f;
  const shapes: Record<string, { width: number; draw: () => void }> = {
    '0': { width: 0.6, draw: () => c.ellipse(0.3, 0.5, 0.27, 0.5, 0, 0, 7) },
    '1': { width: 0.42, draw: () => (c.moveTo(0.06, 0.2), c.lineTo(0.3, 0), c.lineTo(0.3, 1)) },
    '2': {
      width: 0.6,
      draw: () => {
        c.moveTo(0.05, 0.29);
        c.bezierCurveTo(0.03, -0.1, 0.55, -0.1, 0.55, 0.26);
        c.bezierCurveTo(0.55, 0.48, 0.3, 0.64, 0.04, 1);
        c.lineTo(0.57, 1);
      },
    },
    '4': {
      width: 0.62,
      draw: () => (c.moveTo(0.46, 1), c.lineTo(0.46, 0), c.lineTo(0.02, 0.7), c.lineTo(0.6, 0.7)),
    },
    ':': {
      width: 0.2,
      draw: () => (
        c.moveTo(0.1, 0.3),
        c.lineTo(0.1, 0.302),
        c.moveTo(0.1, 0.72),
        c.lineTo(0.1, 0.722)
      ),
    },
  };
  const letters = [...`${HOUR}:${MINUTE}`].map((l) => shapes[l]!);
  const space = 0.13;
  const total = letters.reduce((sum, l) => sum + l.width + space, -space);
  let at = x - (total * size) / 2;
  c.strokeStyle = colour;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const l of letters) {
    c.save();
    c.translate(at, y - size);
    c.scale(size, size);
    c.lineWidth = l === shapes[':'] ? 0.075 : 0.034;
    c.beginPath();
    l.draw();
    c.stroke();
    c.restore();
    at += (l.width + space) * size;
  }
}

/** 2007: glass panels, deep shine and a control that slides. */
function glossyFace(f: Face) {
  const { c, w, h, u, tone } = f;
  const shine = (y: number, tall: number) => {
    const g = c.createLinearGradient(0, y, 0, y + tall);
    g.addColorStop(0, 'rgba(92,96,106,0.78)');
    g.addColorStop(0.49, 'rgba(34,36,42,0.76)');
    g.addColorStop(0.5, 'rgba(8,9,12,0.76)');
    g.addColorStop(1, 'rgba(20,22,27,0.76)');
    c.fillStyle = g;
    c.fillRect(0, y, w, tall);
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.fillRect(0, y, w, Math.max(1, u * 0.3));
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillRect(0, y + tall - Math.max(1, u * 0.3), w, Math.max(1, u * 0.3));
  };
  const status = u * 6.6;
  const top = Math.min(u * 32, h * 0.24);
  c.fillStyle = 'rgba(0,0,0,0.82)';
  c.fillRect(0, 0, w, status);
  statusBar(f, status * 0.73, u * 4, u * 2.5, '#e8eaee', false);
  shine(status, top);
  const raised = (draw: () => void) => {
    c.shadowColor = 'rgba(0,0,0,0.8)';
    c.shadowOffsetY = -u * 0.35;
    draw();
    c.shadowColor = 'transparent';
    c.shadowOffsetY = 0;
  };
  raised(() => text(f, `${HOUR}:${MINUTE}`, w / 2, status + top * 0.6, top * 0.56, 500, '#ffffff'));
  raised(() => text(f, DATE, w / 2, status + top * 0.86, top * 0.17, 500, '#ffffff'));

  const low = Math.min(u * 30, h * 0.2);
  const y0 = h - low;
  shine(y0, low);
  const [tx, tw, th] = [u * 7, w - u * 14, low * 0.54];
  const ty = y0 + (low - th) / 2;
  const well = c.createLinearGradient(0, ty, 0, ty + th);
  well.addColorStop(0, 'rgba(0,0,0,0.85)');
  well.addColorStop(1, 'rgba(60,64,72,0.75)');
  rounded(f, tx, ty, tw, th, th * 0.24, well);
  c.strokeStyle = 'rgba(255,255,255,0.22)';
  c.lineWidth = Math.max(1, u * 0.25);
  c.stroke();
  const [kw, kh] = [th * 1.5, th * 0.84];
  const kx = tx + (th - kh) / 2;
  const ky = ty + (th - kh) / 2;
  const knob = c.createLinearGradient(0, ky, 0, ky + kh);
  knob.addColorStop(0, '#ffffff');
  knob.addColorStop(0.5, '#d5d8de');
  knob.addColorStop(0.51, '#b9bdc6');
  knob.addColorStop(1, '#dfe2e8');
  rounded(f, kx, ky, kw, kh, kh * 0.2, knob);
  c.fillStyle = tone(0.5, 1);
  const [ax, ay, s] = [kx + kw / 2, ky + kh / 2, kh * 0.27];
  c.beginPath();
  for (const [dx, dy] of [
    [-1.3, -0.45],
    [0.1, -0.45],
    [0.1, -1],
    [1.3, 0],
    [0.1, 1],
    [0.1, 0.45],
    [-1.3, 0.45],
  ] as const)
    c.lineTo(ax + dx * s, ay + dy * s);
  c.fill();
  const sweep = c.createLinearGradient(tx + kw, 0, tx + tw, 0);
  sweep.addColorStop(0, 'rgba(255,255,255,0.4)');
  sweep.addColorStop(0.42, 'rgba(255,255,255,1)');
  sweep.addColorStop(0.75, 'rgba(255,255,255,0.4)');
  text(
    f,
    'slide to open',
    tx + kw + (tw - kw) / 2,
    ty + th * 0.63,
    Math.min(th * 0.4, u * 7.4),
    500,
    sweep,
  );
}

function chevron({ c, u }: Face, x: number, y: number, colour: string) {
  c.strokeStyle = colour;
  c.lineWidth = u * 0.8;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - u * 3.4, y + u * 1.7);
  c.lineTo(x, y);
  c.lineTo(x + u * 3.4, y + u * 1.7);
  c.stroke();
}

/** 2013: everything flat, hairline figures and a lot of space. */
function thinFace(f: Face) {
  const { w, h, u, ink } = f;
  statusBar(f, u * 5.2, u * 3.6, u * 4, ink(0.95), true);
  const size = Math.min(u * 21, h * 0.15);
  const y = Math.min(h * 0.11, u * 20) + size;
  thinClock(f, w / 2, y, size, ink(1));
  text(f, DATE, w / 2, y + u * 9, u * 5, 400, ink(0.92));
  chevron(f, w / 2, h - u * 13, ink(0.8));
  text(f, 'Swipe up to open', w / 2, h - u * 5, u * 4.2, 400, ink(0.92));
}

/** 2017: a firm clock, one card for messages and a home bar. */
function cardFace(f: Face) {
  const { c, w, h, u, ink, tone } = f;
  statusBar(f, Math.max(u * 6.4, h * 0.034), u * 3.7, u * 7.5, ink(0.95), true);
  const size = Math.min(u * 25, h * 0.15);
  const y = h * 0.1 + size;
  text(f, `${HOUR}:${MINUTE}`, w / 2, y, size, 500, ink(1));
  text(f, DATE, w / 2, y + u * 8, u * 4.8, 500, ink(0.94));
  const cy = y + u * 17;
  rounded(f, u * 5, cy, w - u * 10, u * 23, u * 3.6, 'rgba(255,255,255,0.86)');
  rounded(f, u * 8.4, cy + u * 3.4, u * 5.4, u * 5.4, u * 1.4, tone(0.58, 1.1));
  text(f, 'Messages', u * 16, cy + u * 7.6, u * 3.6, 500, 'rgba(30,31,35,0.7)', 'left');
  text(f, 'now', w - u * 8.6, cy + u * 7.6, u * 3.4, 400, 'rgba(30,31,35,0.6)', 'right');
  text(f, 'Priya', u * 8.4, cy + u * 14, u * 4.1, 600, '#1d1e21', 'left');
  text(f, 'Got the table by the window', u * 8.4, cy + u * 19.2, u * 4.1, 400, '#1d1e21', 'left');
  c.globalAlpha = 0.9;
  rounded(f, w / 2 - u * 17, h - u * 3.4, u * 34, u * 1.3, u, ink(1));
  c.globalAlpha = 1;
}

/** 2020 onwards: a heavy clock in the colour of the picture, small tools and shortcuts. */
function boldFace(f: Face) {
  const { c, w, h, u, ink, design } = f;
  statusBar(f, Math.max(u * 7.2, h * 0.036), u * 4, u * 8.5, ink(0.96), true);
  const tall = h / w > 1.7;
  const size = u * (tall ? 31 : 26);
  const y0 = tall ? h * 0.105 : h * 0.1;
  text(f, DATE, w / 2, y0 + u * 4, u * 5.2, 600, ink(0.92));
  text(f, `${HOUR}:${MINUTE}`, w / 2, y0 + u * 6 + size * 0.82, size, 700, ink(0.97));

  // Battery left, the weather, and what is on next.
  const y = y0 + u * 12 + size * 0.82;
  const r = u * 7.6;
  const pane = ink(0.17);
  const [x1, x2, x3] = [u * 15.5, u * 33.5, u * 44];
  c.fillStyle = pane;
  c.beginPath();
  c.arc(x1, y + r, r, 0, 7);
  c.arc(x2, y + r, r, 0, 7);
  c.fill();
  c.lineWidth = u * 1.25;
  c.lineCap = 'round';
  c.strokeStyle = ink(0.28);
  c.beginPath();
  c.arc(x1, y + r, r - u * 1.7, 0, 7);
  c.stroke();
  c.strokeStyle = ink(0.96);
  c.beginPath();
  c.arc(x1, y + r, r - u * 1.7, -Math.PI / 2, Math.PI * 1.1);
  c.stroke();
  text(f, '80', x1, y + r + u * 1.8, u * 5, 700, ink(0.96));
  c.fillStyle = ink(0.96);
  c.beginPath();
  c.arc(x2, y + r - u * 2.2, u * 1.6, 0, 7);
  c.fill();
  c.lineWidth = u * 0.6;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    c.moveTo(x2 + Math.cos(a) * u * 2.5, y + r - u * 2.2 + Math.sin(a) * u * 2.5);
    c.lineTo(x2 + Math.cos(a) * u * 3.3, y + r - u * 2.2 + Math.sin(a) * u * 3.3);
  }
  c.stroke();
  text(f, '17°', x2 + u * 0.5, y + r + u * 5.2, u * 4, 700, ink(0.96));
  rounded(f, x3, y, w - x3 - u * 8, r * 2, r * 0.62, pane);
  text(f, '12:30', x3 + u * 4.4, y + u * 6.6, u * 4.2, 700, ink(0.96), 'left');
  text(f, 'Lunch with Priya', x3 + u * 4.4, y + u * 11.8, u * 3.9, 500, ink(0.9), 'left');

  const by = h - u * 15.5;
  const button = (x: number) => {
    c.fillStyle = 'rgba(18,18,22,0.42)';
    c.beginPath();
    c.arc(x, by, u * 6.6, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    c.strokeStyle = '#fff';
  };
  const torch = u * 15.5;
  button(torch);
  c.beginPath();
  c.moveTo(torch - u * 1.9, by - u * 3.3);
  c.lineTo(torch + u * 1.9, by - u * 3.3);
  c.lineTo(torch + u * 1.9, by - u * 2.1);
  c.lineTo(torch + u * 1.05, by - u * 0.5);
  c.lineTo(torch + u * 1.05, by + u * 3.4);
  c.lineTo(torch - u * 1.05, by + u * 3.4);
  c.lineTo(torch - u * 1.05, by - u * 0.5);
  c.lineTo(torch - u * 1.9, by - u * 2.1);
  c.fill();
  const shot = w - u * 15.5;
  button(shot);
  c.beginPath();
  c.roundRect(shot - u * 3.4, by - u * 1.9, u * 6.8, u * 4.6, u * 1.1);
  c.roundRect(shot - u * 1.3, by - u * 2.9, u * 2.6, u * 1.6, u * 0.5);
  c.fill();
  c.fillStyle = 'rgba(18,18,22,0.9)';
  c.beginPath();
  c.arc(shot, by + u * 0.4, u * 1.45, 0, 7);
  c.fill();
  if (design.inside.unlock === 'underScreen' || design.inside.unlock === 'faceAndUnder')
    fingerprint(f, w / 2, h * 0.79);
  rounded(f, w / 2 - u * 17, h - u * 3.4, u * 34, u * 1.25, u, 'rgba(255,255,255,0.92)');
}

function fingerprint({ c, u }: Face, x: number, y: number) {
  c.fillStyle = 'rgba(18,18,22,0.3)';
  c.beginPath();
  c.arc(x, y, u * 7.4, 0, 7);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.9)';
  c.lineWidth = u * 0.55;
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const r = u * (1 + i * 1.15);
    c.beginPath();
    c.ellipse(
      x,
      y - u * 0.4,
      r * 0.82,
      r,
      0,
      Math.PI * (0.9 - i * 0.05),
      Math.PI * (2.1 + i * 0.05),
    );
    c.lineTo(x + r * 0.76, y + u * (1.4 + i * 0.4));
    c.stroke();
  }
}

// ---------------------------------------------------------------------------
// The picture on the screen
// ---------------------------------------------------------------------------

function canvas(width: number, height: number): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element.getContext('2d')!;
}

/** Whether the part of a picture behind the clock is light. */
function isBright(c: CanvasRenderingContext2D, w: number, h: number): boolean {
  const dot = canvas(4, 4);
  dot.drawImage(c.canvas, w * 0.15, h * 0.08, w * 0.7, h * 0.22, 0, 0, 4, 4);
  const { data } = dot.getImageData(0, 0, 4, 4);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4)
    sum += 0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!;
  return sum / (data.length / 4) > 178;
}

/** Calms the picture behind the clock, so the words read on any wallpaper. */
function scrim(f: Face) {
  const veil = (alpha: number) =>
    f.bright ? f.tone(0.98, 0.3, 0, alpha) : f.tone(0.2, 0.8, -10, alpha);
  const g = f.c.createLinearGradient(0, 0, 0, f.h * 0.5);
  g.addColorStop(0, veil(0.34));
  g.addColorStop(0.55, veil(0.26));
  g.addColorStop(1, veil(0));
  f.c.fillStyle = g;
  f.c.fillRect(0, 0, f.w, f.h * 0.5);
}

function paintFace(design: PhoneDesign, w: number, h: number): CanvasRenderingContext2D {
  const c = canvas(w, h);
  const { wallpaper, wallpaperColour } = design.display;
  paintWallpaper(c, w, h, wallpaper, wallpaperColour);
  const tones = tonesOf(wallpaperColour);
  const bright = isBright(c, w, h);
  const ink = (alpha = 1) =>
    bright ? tones.tone(0.24, 0.8, 0, alpha) : tones.tone(0.985, 0.16, 0, alpha);
  const face: Face = { c, w, h, ...tones, u: w / 100, design, bright, ink };
  const { year } = design;
  if (year >= 2013) scrim(face);
  if (year < 2013) glossyFace(face);
  else if (year < 2017) thinFace(face);
  else if (year < 2020) cardFace(face);
  else boldFace(face);
  return c;
}

/** Older panels have big pixels, washed-out colour and black that glows. */
function throughPanel(c: CanvasRenderingContext2D, w: number, h: number, design: PhoneDesign) {
  const panel = pick(catalog.panels, design.display.panel);
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = `rgba(128,128,128,${((1 - panel.colour) * 0.34).toFixed(3)})`;
  c.fillRect(0, 0, w, h);
  if (panel.kind === 'lcd') {
    const lift = Math.round((1 - panel.contrast) * 46);
    c.globalCompositeOperation = 'screen';
    c.fillStyle = `rgb(${lift},${lift + 1},${Math.round(lift * 1.18)})`;
    c.fillRect(0, 0, w, h);
  }
  c.globalCompositeOperation = 'source-over';
}

const TALLEST = 1024;

/** Size of the picture. Kept to steps, so dragging a size slider reuses it. */
function pictureSize(design: PhoneDesign) {
  const { width, height } = screenBox(design);
  const shape = width / height;
  const h = shape > 1 ? Math.round(TALLEST / shape / 32) * 32 : TALLEST;
  const w = shape > 1 ? TALLEST : Math.round((TALLEST * shape) / 32) * 32;
  return { w: Math.max(w, 64), h: Math.max(h, 64) };
}

function paintPicture(design: PhoneDesign): HTMLCanvasElement {
  const { w, h } = pictureSize(design);
  const { across } = pick(catalog.resolutions, design.display.resolution);
  const zoom = Math.floor(w / across);
  if (zoom < 2) {
    const c = paintFace(design, w, h);
    throughPanel(c, w, h, design);
    return c.canvas;
  }
  // So few pixels that you can see them: paint small and enlarge without smoothing.
  const small = paintFace(design, across, Math.round((across * h) / w));
  throughPanel(small, small.canvas.width, small.canvas.height, design);
  const c = canvas(across * zoom, small.canvas.height * zoom);
  c.imageSmoothingEnabled = false;
  c.drawImage(small.canvas, 0, 0, c.canvas.width, c.canvas.height);
  return c.canvas;
}

const KEPT = 8;
const pictures = new Map<string, CanvasTexture>();

/** The lock screen as a texture. Remembered, so the same screen is only painted once. */
function screenTexture(design: PhoneDesign): CanvasTexture {
  const { wallpaper, wallpaperColour, panel, resolution, cutout } = design.display;
  const { year } = design;
  const era = [2013, 2017, 2020].filter((y) => year >= y).length;
  const { w, h } = pictureSize(design);
  const side = cutout === 'punchLeft' || cutout === 'punchRight' ? cutout : '';
  const finger = design.inside.unlock === 'underScreen' || design.inside.unlock === 'faceAndUnder';
  const key = [wallpaper, wallpaperColour, panel, resolution, side, era, finger, w, h].join();
  const old = pictures.get(key);
  if (old) {
    // Most recently used goes last.
    pictures.delete(key);
    pictures.set(key, old);
    return old;
  }
  const picture = paintPicture(design);
  const texture = new CanvasTexture(picture);
  paintAgainWithFont(texture, () =>
    picture.getContext('2d')!.drawImage(paintPicture(design), 0, 0),
  );
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.userData.shared = true;
  pictures.set(key, texture);
  if (pictures.size > KEPT) {
    const [name, oldest] = pictures.entries().next().value!;
    // Only frees the graphics memory; a phone that still shows it uploads it again.
    oldest.dispose();
    pictures.delete(name);
  }
  return texture;
}

/** The lit area. Follows the curve of the glass, so waterfall edges work. */
function screenGeometry(design: PhoneDesign, shape: BodyShape): BufferGeometry {
  const { width: w, height: h, radius: r, y: cy } = screenBox(design);
  // Rows and columns bunch up towards the edges, where the glass bends.
  const bends = [0, 0.35, 0.8, 1.4, 2.1, 3, 4, 5.2, 7];
  const arc = Array.from(
    { length: 11 },
    (_, i) => r * (1 - Math.sin((i / 10) * (Math.PI / 2)) ** 0.8),
  );
  const rows = [...bends, ...arc, h / 2]
    .filter((d) => d <= h / 2)
    .sort((p, q) => p - q)
    .filter((d, i, all) => !i || d - all[i - 1]! > 0.04);
  const heights = [
    ...rows.map((d) => h / 2 - d),
    ...rows
      .slice(0, -1)
      .reverse()
      .map((d) => d - h / 2),
  ];
  const halfAt = (y: number) => {
    const into = Math.min(1, Math.max(0, (Math.abs(y) - (h / 2 - r)) / r));
    return w / 2 - r + r * (1 - into ** 2.5) ** 0.4;
  };
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const across = bends.length * 2 + 1;
  heights.forEach((y, row) => {
    const half = halfAt(y);
    for (let i = 0; i < across; i++) {
      const fromEdge = Math.min(half, bends[Math.min(i, across - 1 - i)] ?? half);
      const x = i < bends.length ? fromEdge - half : half - fromEdge;
      const z = shape.frontZ(insetAt(x, y + cy, shape.width, shape.height, shape.radius));
      position.push(x, y + cy, z + 0.03);
      uv.push(x / w + 0.5, y / h + 0.5);
      if (!row || !i) continue;
      const at = row * across + i;
      index.push(at - across - 1, at - 1, at, at - across - 1, at, at - across);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function panelMaterial(design: PhoneDesign, on: boolean): MeshPhysicalMaterial {
  const { panel, brightness } = design.display;
  const { kind } = pick(catalog.panels, panel);
  const m = new MeshPhysicalMaterial({
    // Switched off, an LCD is a dark grey sheet; an OLED is as black as its border.
    color: kind === 'lcd' ? 0x0f1013 : 0x030304,
    roughness: kind === 'lcd' ? 0.3 : 0.12,
    specularIntensity: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  });
  if (!on) return m;
  m.emissive.set(0xffffff);
  m.emissiveMap = screenTexture(design);
  // The base would add a second reflection under the clear coat and turn black to grey.
  m.specularIntensity = 0;
  // Brighter panels look brighter, within what a picture of a phone can show.
  m.emissiveIntensity = 0.86 + 0.2 * Math.min(1, Math.log10(Math.max(brightness, 250) / 250) / 1.1);
  return m;
}

/** Glass over a notch, in the colour of the front. Follows the curve of the screen. */
function notchPatch(design: PhoneDesign, shape: BodyShape): Mesh | null {
  const edge = notchEdge(design);
  if (!edge) return null;
  const top = edge[0]![1] + 0.6;
  const rows = 5;
  const position: number[] = [];
  const index: number[] = [];
  edge.forEach(([x, low], i) => {
    for (let r = 0; r <= rows; r++) {
      const y = low + ((top - low) * r) / rows;
      position.push(
        x,
        y,
        shape.frontZ(insetAt(x, y, shape.width, shape.height, shape.radius)) + 0.05,
      );
    }
    if (!i) return;
    const [a, b] = [(i - 1) * (rows + 1), i * (rows + 1)];
    for (let r = 0; r < rows; r++) index.push(a + r, b + r, b + r + 1, a + r, b + r + 1, a + r + 1);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new Mesh(g, surface('glass', 'gloss', design.front.colour));
}

let hidden: MeshBasicMaterial | null = null;

/** Cameras and sensors that look out through the screen. */
function cutoutParts(design: PhoneDesign, shape: BodyShape): Mesh[] {
  const { cutout: kind } = design.display;
  const { cutout, selfie, sensors } = frontLayout(design);
  const at = (x: number, y: number) =>
    shape.frontZ(insetAt(x, y, shape.width, shape.height, shape.radius)) + 0.05;
  if (kind === 'under' && selfie) {
    // Only a faint patch shows where the pixels are spaced out over the camera.
    if (!hidden) {
      hidden = new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.1 });
      hidden.userData.shared = true;
    }
    const g = loft(
      box(selfie.r * 2, selfie.r * 2, selfie.r, 8),
      [
        { inset: 0, z: 0 },
        { inset: 0.05, z: 0 },
      ],
      { cap: true },
    );
    return [new Mesh(g.translate(selfie.x, selfie.y, at(selfie.x, selfie.y)), hidden)];
  }
  if (!cutout) return [];
  const solids: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  if (!notchEdge(design)) {
    const hole = loft(
      box(cutout.width, cutout.height, cutout.radius, 12),
      [
        { inset: 0, z: 0 },
        { inset: 0.05, z: 0 },
      ],
      { cap: true },
    );
    solids.push(
      part(hole.translate(cutout.x, cutout.y, at(cutout.x, cutout.y)), {
        colour: 0x020203,
        rough: 0.1,
      }),
    );
  }
  if (selfie) {
    const camera = frontCamera(selfie.r, design.front.selfie);
    const z = at(selfie.x, selfie.y) + 0.01;
    camera.solids.forEach((g) => solids.push(moved(g, selfie.x, selfie.y, z)));
    camera.glass.forEach((g) => glass.push(moved(g, selfie.x, selfie.y, z)));
  }
  for (const { x, y, r } of sensors) solids.push(...sensor(x, y, r, at(x, y) + 0.01));
  const shine = assemble(glass, glassParts);
  if (shine) shine.renderOrder = 1;
  return [assemble(solids, solidParts), shine].filter((m) => m !== null);
}

/** The screen and whatever looks out through it, seen from the front. */
export function buildScreen(design: PhoneDesign, shape: BodyShape, on: boolean): Group {
  const group = new Group();
  group.add(new Mesh(screenGeometry(design, shape), panelMaterial(design, on)));
  const notch = notchPatch(design, shape);
  if (notch) group.add(notch);
  const parts = cutoutParts(design, shape);
  if (parts.length) group.add(...parts);
  return group;
}
