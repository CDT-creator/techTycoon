import { Color, type MeshPhysicalMaterial } from 'three';
import { catalog, pick } from '../../design/catalog';
import type { BackPattern, PhoneDesign } from '../../design/types';
import { random } from '../grain';
import { canvasTexture, materialFor } from '../surface';

/** Pixels up the back. The pattern is drawn in millimetres and scaled to this. */
const TALL = 1024;

interface Sheet {
  c: CanvasRenderingContext2D;
  /** Millimetres. */
  w: number;
  h: number;
  /** The main colour moved towards the second one. 1 is as far as the strength allows. */
  ink(amount: number): string;
  colour: Color;
  colour2: Color;
  strength: number;
  next: () => number;
  /** Leather and cloth are sewn where two pieces meet. */
  sewn: boolean;
}

/** Whether the inside can be seen through the back. */
export const isClear = (design: PhoneDesign) => design.back.material === 'plasticClear';

/** The surface of the back, with its pattern drawn on if it has one. */
export function backMaterial(design: PhoneDesign): MeshPhysicalMaterial {
  const { back } = design;
  const material = pick(catalog.backs, back.material);
  const m = materialFor(material, back.finish, back.colour);
  if (isClear(design)) m.setValues({ transparent: true, opacity: 0.5 });
  if (back.pattern === 'solid' || back.patternStrength === 0) return m;

  const { width: w, height: h } = design.body;
  const canvas = document.createElement('canvas');
  canvas.height = TALL;
  canvas.width = Math.round((TALL * w) / h);
  const c = canvas.getContext('2d')!;
  c.scale(canvas.width / w, TALL / h);
  const colour = new Color(back.colour);
  const colour2 = new Color(back.colour2);
  const strength = Math.min(1, Math.max(0, back.patternStrength));
  const sheet: Sheet = {
    c,
    w,
    h,
    colour,
    colour2,
    strength,
    ink: (amount) => css(colour.clone().lerp(colour2, amount * strength)),
    next: random(7),
    sewn: material.look === 'leather' || material.look === 'fabric',
  };
  c.fillStyle = css(colour);
  c.fillRect(0, 0, w, h);
  patterns[back.pattern](sheet);

  // The colours are in the picture now, so the material only keeps its brightness.
  const most = Math.max(...colour, ...colour2);
  m.color.setScalar(Math.min(m.userData.gain, 1 / Math.max(most, 1e-4)));
  m.map = canvasTexture(canvas);
  if (back.pattern === 'facets') tiltFacets(m, sheet);
  if (back.pattern === 'aurora' && (material.look === 'glass' || material.look === 'ceramic'))
    m.setValues({ iridescence: 0.5 * strength, iridescenceIOR: 1.5 });
  return m;
}

const css = (c: Color) => `#${c.getHexString()}`;

const patterns: Record<BackPattern, (s: Sheet) => void> = {
  solid: () => {},

  gradient({ c, w, h, ink }) {
    const g = c.createLinearGradient(w * 0.2, 0, w * 0.8, h);
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      g.addColorStop(t, ink(t * t * (3 - 2 * t)));
    }
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  },

  twotone(s) {
    const { c, w, h, ink } = s;
    const y = h * 0.64;
    c.fillStyle = ink(1);
    c.fillRect(0, y, w, h - y);
    if (s.sewn) seam(s, 0, y, w, y);
    else line(c, 'rgba(0,0,0,.35)', 0.18, 0, y, w, y);
  },

  stripe(s) {
    const { c, w, h, ink } = s;
    const band = w * 0.24;
    const x = w / 2 - band / 2;
    c.fillStyle = ink(1);
    c.fillRect(x, 0, band, h);
    for (const at of [x - w * 0.055, x + band + w * 0.055 - w * 0.022])
      c.fillRect(at, 0, w * 0.022, h);
    if (s.sewn) {
      seam(s, x, 0, x, h);
      seam(s, x + band, h, x + band, 0);
    }
  },

  pinstripe({ c, w, h, ink }) {
    const count = Math.round(w / 3);
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count) * w;
      line(c, ink(1), 0.3, x, 0, x, h);
    }
  },

  grid({ c, w, h, ink }) {
    const across = Math.round(w / 6);
    const step = w / across;
    const up = Math.ceil(h / step / 2);
    for (let i = 0; i < across; i++)
      line(c, ink(1), 0.26, (i + 0.5) * step, 0, (i + 0.5) * step, h);
    for (let j = -up; j <= up; j++) line(c, ink(1), 0.26, 0, h / 2 + j * step, w, h / 2 + j * step);
  },

  dots({ c, w, h, ink }) {
    const step = w / Math.round(w / 3.6);
    const rise = step * 0.866;
    c.fillStyle = ink(1);
    c.beginPath();
    for (let j = 0; j * rise < h + step; j++) {
      const y = j * rise;
      const r = step * (0.05 + 0.36 * (y / h) ** 1.2);
      for (let x = (j % 2) * (step / 2); x <= w + step; x += step) {
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    c.fill();
  },

  waves({ c, w, h, ink }) {
    c.lineCap = 'round';
    const count = Math.round(h / 4.2);
    for (let i = -6; i < count + 6; i++) {
      const y = (i / count) * h;
      c.beginPath();
      for (let k = 0; k <= 48; k++) {
        const x = (k / 48) * w;
        const swell =
          Math.sin((x / w) * 4.4 + (y / h) * 5) * 6 + Math.sin((x / w) * 9 - (y / h) * 7) * 2.2;
        c.lineTo(x, y + swell);
      }
      c.lineWidth = 0.35 + 0.95 * (0.5 + 0.5 * Math.sin((y / h) * 9));
      c.strokeStyle = ink(0.45 + 0.55 * (0.5 + 0.5 * Math.sin((y / h) * 9)));
      c.stroke();
    }
  },

  facets(s) {
    for (const f of facets(s)) {
      s.c.fillStyle = s.ink(f.tone);
      s.c.strokeStyle = s.c.fillStyle;
      trace(s.c, f.points);
      s.c.fill();
      s.c.lineWidth = 0.08;
      s.c.stroke();
    }
  },

  aurora({ c, w, h, colour, colour2, strength }) {
    // Worked out small and stretched, which is also what makes it soft.
    const small = document.createElement('canvas');
    small.width = 96;
    small.height = 192;
    const sc = small.getContext('2d')!;
    const image = sc.createImageData(96, 192);
    // A third colour a little way round the wheel, on the side nearer the main colour.
    const [from, to] = [colour2, colour].map((x) => x.getHSL({ h: 0, s: 0, l: 0 }));
    const round = ((to!.h - from!.h + 1.5) % 1) - 0.5;
    const third = new Color().setHSL(
      (from!.h + Math.sign(round) * 0.12 + 1) % 1,
      from!.s,
      Math.min(0.75, from!.l * 1.1),
    );
    const out = new Color();
    for (let y = 0, i = 0; y < 192; y++) {
      for (let x = 0; x < 96; x++, i += 4) {
        const u = x / 96;
        const v = y / 192;
        const curtain = Math.sin(u * 5.2 + Math.sin(v * 3.1 + 0.6) * 1.9 + v * 1.4);
        const ripple = Math.sin(u * 11 - v * 6 + Math.sin(v * 8) * 0.7);
        const glow =
          Math.max(0, curtain * 0.72 + ripple * 0.2 + 0.22) * (0.45 + 0.55 * Math.sin(Math.PI * v));
        out.copy(colour).lerp(colour2, Math.min(1, glow * 1.15) * strength);
        out.lerp(third, Math.max(0, ripple * curtain) * 0.6 * strength);
        const px = out.getHex();
        image.data[i] = px >> 16;
        image.data[i + 1] = (px >> 8) & 255;
        image.data[i + 2] = px & 255;
        image.data[i + 3] = 255;
      }
    }
    sc.putImageData(image, 0, 0);
    c.imageSmoothingQuality = 'high';
    c.drawImage(small, 0, 0, w, h);
  },

  terrazzo({ c, w, h, colour, colour2, strength, next }) {
    const white = new Color(1, 1, 1);
    const black = new Color(0, 0, 0);
    const chips = [
      colour2,
      colour2.clone().lerp(white, 0.5),
      colour2.clone().lerp(black, 0.55),
      colour.clone().lerp(white, 0.55),
      colour.clone().lerp(black, 0.4),
    ].map(css);
    c.globalAlpha = strength;
    const placed: [number, number, number][] = [];
    for (let i = 0; i < 1500; i++) {
      // Large chips first, then smaller ones in the gaps.
      const r = 3.6 * (1 - i / 1500) ** 2 + 0.35;
      const x = next() * w;
      const y = next() * h;
      if (placed.some(([px, py, pr]) => Math.hypot(px - x, py - y) < pr + r + 0.25)) continue;
      placed.push([x, y, r]);
      const sides = 5 + Math.floor(next() * 3);
      const turn = next() * 6;
      c.fillStyle = chips[Math.floor(next() * chips.length)]!;
      trace(
        c,
        Array.from({ length: sides }, (_, k) => {
          const a = turn + (k / sides) * Math.PI * 2;
          const d = r * (0.72 + next() * 0.4);
          return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8];
        }),
      );
      c.fill();
    }
    c.globalAlpha = 1;
  },

  circuit({ c, w, h, ink, next }) {
    const step = 2.2;
    const across = Math.floor(w / step);
    const up = Math.floor(h / step);
    const used = new Set<number>();
    const key = (x: number, y: number) => y * 1000 + x;
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = c.fillStyle = ink(1);
    const pad = (x: number, y: number) => {
      c.lineWidth = 0.3;
      c.beginPath();
      c.arc(x * step, y * step, 0.55, 0, Math.PI * 2);
      c.stroke();
    };
    for (let n = 0; n < 260; n++) {
      let x = Math.floor(next() * across) + 1;
      let y = Math.floor(next() * up) + 1;
      if (used.has(key(x, y))) continue;
      let turn = Math.floor(next() * 4) * 2;
      const path: [number, number][] = [[x, y]];
      used.add(key(x, y));
      for (let i = 0; i < 26; i++) {
        if (next() < 0.22) turn = (turn + (next() < 0.5 ? 1 : 7)) % 8;
        const nx = x + Math.round(Math.cos((turn * Math.PI) / 4));
        const ny = y + Math.round(Math.sin((turn * Math.PI) / 4));
        if (used.has(key(nx, ny)) || nx < 0 || ny < 0 || nx > across + 1 || ny > up + 1) break;
        [x, y] = [nx, ny];
        used.add(key(x, y));
        path.push([x, y]);
      }
      if (path.length < 4) continue;
      // Stop the line at the rim of the pads, so they read as rings.
      const points = path.map(([px, py]) => [px * step, py * step]);
      shorten(points, 0.55);
      shorten(points.reverse(), 0.55);
      c.lineWidth = n % 7 === 0 ? 0.62 : 0.32;
      trace(c, points, false);
      c.stroke();
      pad(...path[0]!);
      pad(...path[path.length - 1]!);
    }
  },
};

function line(
  c: CanvasRenderingContext2D,
  style: string,
  width: number,
  ...at: [number, number, number, number]
) {
  c.strokeStyle = style;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(at[0], at[1]);
  c.lineTo(at[2], at[3]);
  c.stroke();
}

function trace(c: CanvasRenderingContext2D, points: number[][], closed = true) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x!, y!);
  if (closed) c.closePath();
}

/** Moves the first point towards the second. */
function shorten(points: number[][], by: number) {
  const [a, b] = points as [number[], number[]];
  const d = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!);
  a[0]! += ((b[0]! - a[0]!) * by) / d;
  a[1]! += ((b[1]! - a[1]!) * by) / d;
}

/** Two pieces meeting, with a row of stitches to the left of the line. */
function seam({ c, colour, colour2 }: Sheet, x0: number, y0: number, x1: number, y1: number) {
  line(c, 'rgba(0,0,0,.55)', 0.5, x0, y0, x1, y1);
  const d = Math.hypot(x1 - x0, y1 - y0);
  const ox = ((y1 - y0) / d) * 1.7;
  const oy = (-(x1 - x0) / d) * 1.7;
  const thread = colour2.clone().lerp(new Color(1, 1, 1), 0.45);
  if (thread.getHSL({ h: 0, s: 0, l: 0 }).l - colour.getHSL({ h: 0, s: 0, l: 0 }).l < 0.12)
    thread.multiplyScalar(0.3);
  c.setLineDash([2.1, 0.9]);
  c.lineCap = 'round';
  line(c, 'rgba(0,0,0,.4)', 0.75, x0 + ox + 0.1, y0 + oy + 0.18, x1 + ox + 0.1, y1 + oy + 0.18);
  line(c, css(thread), 0.55, x0 + ox, y0 + oy, x1 + ox, y1 + oy);
  c.setLineDash([]);
}

interface Facet {
  points: number[][];
  tone: number;
  lean: [number, number];
}

/** A crumpled-paper net of triangles. The same every time. */
function facets({ w, h }: Sheet): Facet[] {
  const next = random(23);
  const across = 5;
  const up = Math.round((across * h) / w);
  const points = Array.from({ length: up + 1 }, (_, j) =>
    Array.from({ length: across + 1 }, (_, i) => [
      ((i + (i % across ? (next() - 0.5) * 0.75 : 0)) / across) * w,
      ((j + (j % up ? (next() - 0.5) * 0.75 : 0)) / up) * h,
    ]),
  );
  const list: Facet[] = [];
  const add = (...corners: number[][]) =>
    list.push({ points: corners, tone: next(), lean: [next() * 2 - 1, next() * 2 - 1] });
  for (let j = 0; j < up; j++)
    for (let i = 0; i < across; i++) {
      const [a, b, c, d] = [
        points[j]![i]!,
        points[j]![i + 1]!,
        points[j + 1]![i + 1]!,
        points[j + 1]![i]!,
      ];
      if (next() < 0.5) {
        add(a, b, c);
        add(a, c, d);
      } else {
        add(a, b, d);
        add(b, c, d);
      }
    }
  return list;
}

/** Leans each facet its own way, so they flash one after another as the phone turns. */
function tiltFacets(m: MeshPhysicalMaterial, s: Sheet) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  c.scale(512 / s.w, 1024 / s.h);
  for (const f of facets(s)) {
    const [x, y] = f.lean;
    c.fillStyle = c.strokeStyle = `rgb(${128 + x * 14},${128 + y * 14},254)`;
    c.lineWidth = 0.1;
    trace(c, f.points);
    c.fill();
    c.stroke();
  }
  const t = canvasTexture(canvas, false);
  if (m.clearcoat) m.clearcoatNormalMap = t;
  m.normalMap = t;
  m.normalScale.setScalar(s.strength);
  m.clearcoatNormalScale.setScalar(s.strength);
}
