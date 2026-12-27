import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  MeshStandardMaterial,
  ShapeUtils,
  SRGBColorSpace,
  Vector2,
} from 'three';
import { catalog, pick } from '../../design/catalog';
import type { PhoneDesign } from '../../design/types';
import { outline, type OutlinePoint } from '../solid';

/**
 * The circuit boards, and the tools the whole inside of the phone is made with:
 * one atlas for every surface (`Atlas`) and one geometry per layer (`Batch`), so
 * each layer is a single draw call.
 *
 * Parts are laid out in millimetres as seen from behind: x to the right, y up and
 * z towards the back. `Batch` turns them round to the phone's front space.
 */
export interface Point {
  x: number;
  y: number;
}
/** Centre and size. */
export interface Rect extends Point {
  w: number;
  h: number;
}

export const overlaps = (a: Rect, b: Rect, gap = 0) =>
  Math.abs(a.x - b.x) * 2 < a.w + b.w + gap * 2 && Math.abs(a.y - b.y) * 2 < a.h + b.h + gap * 2;

const holds = (outer: Rect, p: Point, margin: number) =>
  Math.abs(p.x - outer.x) <= outer.w / 2 - margin &&
  Math.abs(p.y - outer.y) <= outer.h / 2 - margin;

export const grown = (r: Rect, by: number): Rect => ({ ...r, w: r.w + by * 2, h: r.h + by * 2 });

export const corners = ({ x, y, w, h }: Rect): Point[] => [
  { x: x + w / 2, y: y + h / 2 },
  { x: x - w / 2, y: y + h / 2 },
  { x: x - w / 2, y: y - h / 2 },
  { x: x + w / 2, y: y - h / 2 },
];

export function around(rects: Rect[]): Rect {
  const all = rects.flatMap(corners);
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { x: (l + r) / 2, y: (b + t) / 2, w: r - l, h: t - b };
}

export const bottomOf = (r: Rect) => r.y - r.h / 2;
export const topOf = (r: Rect) => r.y + r.h / 2;

/** Repeatable random numbers, so a small change never reshuffles the board. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------------- outlines */

/**
 * Outlines of a union of rectangles with others cut away. The solid is always on
 * the left, so outer loops run anticlockwise and holes clockwise.
 */
function trace(add: Rect[], cut: Rect[]): Point[][] {
  const sorted = (values: number[]) =>
    values.sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - all[i - 1]! > 1e-3);
  const all = [...add, ...cut];
  const xs = sorted(all.flatMap((r) => [r.x - r.w / 2, r.x + r.w / 2]));
  const ys = sorted(all.flatMap((r) => [r.y - r.h / 2, r.y + r.h / 2]));
  const filled = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
    const p = { x: (xs[i]! + xs[i + 1]!) / 2, y: (ys[j]! + ys[j + 1]!) / 2 };
    return add.some((r) => holds(r, p, 0)) && !cut.some((r) => holds(r, p, 0));
  };
  const next = new Map<string, [number, number][]>();
  const edge = (a: [number, number], b: [number, number]) =>
    next.set(a.join(), [...(next.get(a.join()) ?? []), b]);
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++) {
      if (!filled(i, j)) continue;
      if (!filled(i, j - 1)) edge([i, j], [i + 1, j]);
      if (!filled(i + 1, j)) edge([i + 1, j], [i + 1, j + 1]);
      if (!filled(i, j + 1)) edge([i + 1, j + 1], [i, j + 1]);
      if (!filled(i - 1, j)) edge([i, j + 1], [i, j]);
    }
  const loops: Point[][] = [];
  for (const [start, ends] of next)
    while (ends.length) {
      const loop: Point[] = [];
      let key = start;
      do {
        const [i, j] = next.get(key)!.pop()!;
        loop.push({ x: xs[i]!, y: ys[j]! });
        key = `${i},${j}`;
      } while (key !== start);
      loops.push(loop.filter((p, k) => bends(loop.at(k - 1)!, p, loop[(k + 1) % loop.length]!)));
    }
  return loops;
}

const bends = (a: Point, b: Point, c: Point) =>
  Math.abs((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)) > 1e-6;

/** Rounds the corners of a loop, with more steps on large curves. */
export function soften(loop: Point[], radius: (p: Point) => number): Point[] {
  return loop.flatMap((p, i) => {
    const a = loop.at(i - 1)!;
    const b = loop[(i + 1) % loop.length]!;
    const la = Math.hypot(a.x - p.x, a.y - p.y);
    const lb = Math.hypot(b.x - p.x, b.y - p.y);
    // Neighbouring curves share the edge between them in proportion.
    const want = radius(p);
    const share = (long: number, other: Point) => (long * want) / (want + radius(other));
    const r = Math.min(want, share(la, a), share(lb, b));
    const steps = r > 3 ? 8 : 4;
    const from = { x: p.x + ((a.x - p.x) / la) * r, y: p.y + ((a.y - p.y) / la) * r };
    const to = { x: p.x + ((b.x - p.x) / lb) * r, y: p.y + ((b.y - p.y) / lb) * r };
    const centre = { x: from.x + to.x - p.x, y: from.y + to.y - p.y };
    return Array.from({ length: steps + 1 }, (_, k) => {
      const t = (k / steps) * (Math.PI / 2);
      const [c, s] = [Math.cos(t), Math.sin(t)];
      return {
        x: centre.x + (from.x - centre.x) * c + (to.x - centre.x) * s,
        y: centre.y + (from.y - centre.y) * c + (to.y - centre.y) * s,
      };
    });
  });
}

/** Anticlockwise circle; `hole` runs it the other way. */
export function circle(x: number, y: number, r: number, steps = 20, hole = false): Point[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = ((hole ? -i : i) / steps) * Math.PI * 2;
    return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
  });
}

/* ------------------------------------------------------------------- atlas */

const SIZE = 1024;

/** An area of the atlas, in pixels. */
export interface Patch {
  x: number;
  y: number;
  w: number;
  h: number;
}
const tile = (x: number, y: number, w: number, h: number): Patch => ({ x, y, w, h });

export const TILES = {
  board: tile(0, 0, 560, 500),
  subBoard: tile(0, 508, 560, 132),
  /** Lies on its side: the top of the phone is on the right. */
  midframe: tile(0, 648, 560, 240),
  antenna: tile(0, 896, 170, 128),
  brushed: tile(178, 896, 180, 128),
  /** Lies on its side too. */
  chamber: tile(366, 896, 194, 128),
  battery: tile(568, 0, 456, 420),
  soc: tile(568, 428, 176, 176),
  ram: tile(752, 428, 132, 150),
  storage: tile(892, 428, 132, 150),
  modem: tile(752, 586, 84, 84),
  radio: tile(844, 586, 60, 60),
  power: tile(912, 586, 84, 60),
  canMarked: tile(568, 612, 176, 130),
  canPlain: tile(752, 678, 150, 110),
  pins: tile(912, 654, 104, 40),
  capacitor: tile(912, 702, 30, 16),
  capacitorDark: tile(950, 702, 30, 16),
  resistor: tile(988, 702, 30, 16),
  inductor: tile(912, 726, 40, 28),
  lens: tile(568, 750, 100, 100),
  screw: tile(676, 750, 60, 60),
  flex: tile(744, 796, 120, 80),
  mesh: tile(872, 796, 80, 80),
  sensor: tile(960, 796, 60, 80),
  speaker: tile(568, 884, 230, 90),
  sim: tile(806, 884, 130, 90),
  matte: tile(568, 982, 40, 40),
  satin: tile(616, 982, 40, 40),
  gloss: tile(664, 982, 40, 40),
  metal: tile(712, 982, 40, 40),
  shiny: tile(760, 982, 40, 40),
  graphite: tile(808, 982, 100, 40),
} satisfies Record<string, Patch>;

export type Tile = keyof typeof TILES;

/** The part of a tile with the same proportions as something `w` by `h`. */
export function fit(t: Patch, w: number, h: number): Patch {
  const scale = Math.min(t.w / w, t.h / h);
  return { x: t.x, y: t.y, w: w * scale, h: h * scale };
}

export interface Ink {
  colour: string;
  /** 0 mirror, 1 chalk. */
  rough: number;
  metal?: number;
  /** Relief, 0 low to 1 high. Flat surfaces are 0.5. */
  high?: number;
}
const GOLD: Ink = { colour: '#e2b45c', rough: 0.3, metal: 1, high: 0.62 };
const TIN: Ink = { colour: '#d3d5d8', rough: 0.34, metal: 1, high: 0.62 };

type Context = CanvasRenderingContext2D;

/** Colour, relief, roughness and metal, painted together. */
export class Atlas {
  private art = canvas();
  private relief = canvas();

  constructor() {
    this.art.fillStyle = '#808080';
    this.art.fillRect(0, 0, SIZE, SIZE);
    this.relief.fillStyle = '#808000';
    this.relief.fillRect(0, 0, SIZE, SIZE);
  }

  /** Draws once in colour and once in relief, so gold ink also shines like gold. */
  ink(i: Ink, draw: (c: Context) => void) {
    const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
    this.art.fillStyle = this.art.strokeStyle = i.colour;
    draw(this.art);
    const surface = `rgb(${byte(i.high ?? 0.5)},${byte(i.rough)},${byte(i.metal ?? 0)})`;
    this.relief.fillStyle = this.relief.strokeStyle = surface;
    draw(this.relief);
  }

  /**
   * Work in millimetres inside a patch. `left` and `top` are its first corner.
   * `quarter` paints for a skin that is turned a quarter.
   */
  on(patch: Patch, scale: number, left: number, top: number, draw: () => void, quarter = false) {
    for (const c of [this.art, this.relief]) {
      c.save();
      c.beginPath();
      c.rect(patch.x, patch.y, patch.w, patch.h);
      c.clip();
      c.translate(patch.x + (quarter ? patch.w : 0), patch.y);
      if (quarter) c.rotate(Math.PI / 2);
      c.scale(scale, scale);
      c.translate(-left, -top);
    }
    draw();
    this.art.restore();
    this.relief.restore();
  }

  fill(i: Ink) {
    this.ink(i, (c) => {
      c.save();
      c.resetTransform();
      c.fillRect(0, 0, SIZE, SIZE);
      c.restore();
    });
  }

  box(x: number, y: number, w: number, h: number, i: Ink, radius = 0) {
    this.ink(i, (c) => {
      c.beginPath();
      c.roundRect(x, y, w, h, radius);
      c.fill();
    });
  }

  frame(x: number, y: number, w: number, h: number, line: number, i: Ink, radius = 0) {
    this.ink(i, (c) => {
      c.lineWidth = line;
      c.beginPath();
      c.roundRect(x, y, w, h, radius);
      c.stroke();
    });
  }

  dot(x: number, y: number, r: number, i: Ink) {
    this.ink(i, (c) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    });
  }

  line(points: Point[], width: number, i: Ink) {
    this.ink(i, (c) => {
      c.lineWidth = width;
      c.lineJoin = 'round';
      c.beginPath();
      points.forEach((p, k) => (k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.stroke();
    });
  }

  /** `size` is the height of the letters in millimetres, `y` their baseline. */
  text(words: string, x: number, y: number, size: number, i: Ink, o: TextStyle = {}) {
    this.ink(i, (c) => {
      c.save();
      c.translate(x, y);
      // Tiny font sizes are spaced badly, so draw large and shrink.
      c.scale(0.02, 0.02);
      c.font = `${o.weight ?? 500} ${size * 70}px ${FACE}`;
      c.textAlign = o.align ?? 'left';
      c.letterSpacing = `${(o.space ?? 0) * size * 70}px`;
      c.fillText(words, 0, 0, o.max ? o.max * 50 : undefined);
      c.restore();
    });
  }

  /** A soft shadow, in colour only. */
  shade(x: number, y: number, w: number, h: number, blur: number, strength: number) {
    const c = this.art;
    c.save();
    c.shadowColor = `rgba(0,0,0,${strength})`;
    // Shadows ignore the current scale and turn, so work out the offset by hand.
    const { a, b } = c.getTransform();
    const scale = Math.hypot(a, b);
    const far = SIZE * 4;
    c.shadowBlur = blur * scale;
    c.shadowOffsetX = (far * a) / scale;
    c.shadowOffsetY = (far * b) / scale;
    c.fillStyle = '#000';
    c.fillRect(x - far / scale, y, w, h);
    c.restore();
  }

  /** Fine marks that stop a surface looking like flat plastic. */
  grain(patch: Patch, count: number, long: number, strength: number, seed: number) {
    const roll = dice(seed);
    this.on(patch, 1, 0, 0, () => {
      for (let i = 0; i < count; i++) {
        const light = roll() > 0.5;
        const x = roll() * patch.w - long / 2;
        const y = roll() * patch.h;
        for (const c of [this.art, this.relief]) {
          c.fillStyle = light ? `rgba(255,255,255,${strength})` : `rgba(0,0,0,${strength})`;
          // Keep the metal channel as it is.
          c.globalCompositeOperation = c === this.relief ? 'soft-light' : 'source-over';
          c.fillRect(x, y, long * (0.4 + roll()), 1);
        }
      }
    });
  }

  material(): MeshStandardMaterial {
    const map = new CanvasTexture(this.art.canvas);
    map.colorSpace = SRGBColorSpace;
    const surface = new CanvasTexture(this.relief.canvas);
    for (const t of [map, surface]) t.anisotropy = 4;
    return new MeshStandardMaterial({
      map,
      bumpMap: surface,
      bumpScale: 1.6,
      roughnessMap: surface,
      metalnessMap: surface,
      roughness: 1,
      metalness: 1,
      vertexColors: true,
    });
  }
}

export const FACE = '"Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif';
/** For asking the browser whether the letters are ready. */
export const FONT = '500 20px "Instrument Sans Variable"';

interface TextStyle {
  align?: CanvasTextAlign;
  weight?: number;
  space?: number;
  /** Squeeze to at most this many millimetres. */
  max?: number;
}

function canvas(): Context {
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  return el.getContext('2d')!;
}

/* ---------------------------------------------------------------- geometry */

export interface Skin {
  patch: Patch;
  tint?: string;
  /** Turn the picture a quarter, for parts that stand upright. */
  quarter?: boolean;
  /** Swap left and right, for a picture that is read from the side facing the screen. */
  mirror?: boolean;
}
export interface BlockStyle {
  radius?: number;
  bevel?: number;
  steps?: number;
  /** Sides, when they are not simply the edge of the top. */
  side?: Skin;
  /** Closes the underside. */
  floor?: Skin;
  /** How dark the foot of the walls is, which grounds a part without shadows. */
  foot?: number;
  /** Stretch the picture over a larger area than this one part. */
  bounds?: Rect;
}

export const skin = (tile: Tile, tint?: string): Skin => ({ patch: TILES[tile], tint });
/** A wide picture, turned when the part stands upright. */
const facing = (tile: Tile, r: Rect): Skin => ({ patch: TILES[tile], quarter: r.h > r.w });

const WHITE = new Color(1, 1, 1);
const tints = new Map<string, Color>();
function colourOf(tint: string | undefined): Color {
  if (!tint) return WHITE;
  let c = tints.get(tint);
  if (!c) tints.set(tint, (c = new Color(tint)));
  return c;
}

export type Triple = [number, number, number];

const apart = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 1e-3;

/** The outline of a plain rectangle: two points at each corner, one for each side. */
const square = (w: number, h: number): OutlinePoint[] =>
  SQUARE.map(([x, y, nx, ny]) => ({ x: (x * w) / 2, y: (y * h) / 2, nx, ny }));
const SQUARE = [
  [1, 1, 1, 0],
  [1, 1, 0, 1],
  [-1, 1, 0, 1],
  [-1, 1, -1, 0],
  [-1, -1, -1, 0],
  [-1, -1, 0, -1],
  [1, -1, 0, -1],
  [1, -1, 1, 0],
] as const;

/** Collects parts into one geometry. */
export class Batch {
  private positions: number[] = [];
  private normals: number[] = [];
  private uvs: number[] = [];
  private colours: number[] = [];
  private index: number[] = [];

  get empty() {
    return this.index.length === 0;
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    g.setIndex(this.index);
    return g;
  }

  /** A box with rounded corners and an optional chamfer round the top. */
  block(r: Rect, z0: number, z1: number, top: Skin, o: BlockStyle = {}) {
    const { radius = 0, bevel = 0, foot = 0.5, side = top, bounds = r } = o;
    const ring = (inset: number) => {
      const [w, h] = [Math.max(r.w - inset * 2, 0.01), Math.max(r.h - inset * 2, 0.01)];
      const edge =
        radius > 0.05
          ? outline(w, h, Math.max(radius - inset, 1e-3), 2, o.steps ?? 3)
          : square(w, h);
      return edge.map((p) => ({ ...p, x: p.x + r.x, y: p.y + r.y }));
    };
    const outer = ring(0);
    this.band(outer, outer, z0, z1 - bevel, [1, 0], side, bounds, [foot, 1]);
    const inner = bevel ? ring(bevel) : outer;
    if (bevel) this.band(outer, inner, z1 - bevel, z1, [0.71, 0.71], side, bounds, [1, 1]);
    this.cap(inner, z1, 1, top, bounds);
    if (o.floor) this.cap(outer, z0, -1, o.floor, bounds);
  }

  /** A flat plate cut to any outline: the first loop is the edge, the rest are holes. */
  sheet(loops: Point[][], z0: number, z1: number, top: Skin, bounds: Rect, o: BlockStyle = {}) {
    const { side = top, floor = top, foot = 0.7 } = o;
    const [edge, ...holes] = loops.map((l) => l.map((p) => new Vector2(p.x, p.y)));
    const points = loops.flat();
    const faces = ShapeUtils.triangulateShape(edge!, holes);
    const front = points.map((p) => this.planar(p, z1, [0, 0, 1], top, bounds, 1));
    const back = points.map((p) => this.planar(p, z0, [0, 0, -1], floor, bounds, 1));
    for (const [a, b, c] of faces as Triple[]) {
      const [pa, pb, pc] = [points[a]!, points[b]!, points[c]!];
      const turn = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x);
      const [j, k] = turn > 0 ? [b, c] : [c, b];
      this.index.push(front[a]!, front[j]!, front[k]!, back[a]!, back[k]!, back[j]!);
    }
    for (const loop of loops)
      loop.forEach((a, i) => {
        const b = loop[(i + 1) % loop.length]!;
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 1e-3) return;
        const n: Triple = [(b.y - a.y) / len, (a.x - b.x) / len, 0];
        this.quad(
          this.planar(a, z0, n, side, bounds, foot),
          this.planar(b, z0, n, side, bounds, foot),
          this.planar(b, z1, n, side, bounds, 1),
          this.planar(a, z1, n, side, bounds, 1),
        );
      });
  }

  /** Spins [radius, z] points round an axis, outside first. */
  turned(x: number, y: number, skin: Skin, sides: number, ...profile: [number, number][]) {
    const bounds = { x, y, w: profile[0]![0] * 2, h: profile[0]![0] * 2 };
    const ring = (r: number): OutlinePoint[] =>
      Array.from({ length: sides + 1 }, (_, i) => {
        const a = (i / sides) * Math.PI * 2;
        const [nx, ny] = [Math.cos(a), Math.sin(a)];
        return { x: x + nx * r, y: y + ny * r, nx, ny };
      });
    for (let i = 0; i < profile.length - 1; i++) {
      const [ra, za] = profile[i]!;
      const [rb, zb] = profile[i + 1]!;
      const len = Math.hypot(rb - ra, zb - za) || 1;
      const lean: [number, number] = [(zb - za) / len, (ra - rb) / len];
      this.band(ring(ra), ring(rb), za, zb, lean, skin, bounds, [1, 1]);
    }
  }

  /** A pipe or wire along some points. `wide` and `high` are half sizes. */
  tube(skin: Skin, wide: number, high: number, sides: number, ...path: Triple[]) {
    let previous: number[] = [];
    path.forEach(([x, y, z], i) => {
      const a = path[Math.max(0, i - 1)]!;
      const b = path[Math.min(path.length - 1, i + 1)]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [sx, sy] = [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
      const ring = Array.from({ length: sides + 1 }, (_, k) => {
        const t = (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(t), Math.sin(t)];
        return this.vertex(
          [x + sx * c * wide, y + sy * c * wide, z + s * high],
          [sx * c, sy * c, s],
          skin,
          0.5,
          0.5,
          0.8 + s * 0.2,
        );
      });
      if (previous.length)
        for (let k = 0; k < sides; k++)
          this.quad(previous[k]!, ring[k]!, ring[k + 1]!, previous[k + 1]!);
      previous = ring;
    });
  }

  /** A thin strip along some points, such as a flex cable. Seen from both sides. */
  ribbon(skin: Skin, width: number, ...path: Triple[]) {
    const rows = path.map(([x, y, z], i) => {
      const a = path[Math.max(0, i - 1)]!;
      const b = path[Math.min(path.length - 1, i + 1)]!;
      const flat = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const long = Math.hypot(flat, b[2] - a[2]);
      const [tx, ty] = [(b[0] - a[0]) / flat, (b[1] - a[1]) / flat];
      const lean = (b[2] - a[2]) / long;
      const up: Triple = [-tx * lean, -ty * lean, flat / long];
      const v = i / (path.length - 1);
      return [1, -1].map((face) =>
        [-1, 1].map((s) =>
          this.vertex(
            [x + (ty * s * width) / 2, y - (tx * s * width) / 2, z + face * 0.03],
            [up[0] * face, up[1] * face, up[2] * face],
            skin,
            (s + 1) / 2,
            v,
            1,
          ),
        ),
      );
    });
    for (let i = 0; i < rows.length - 1; i++) {
      const [a, b] = [rows[i]!, rows[i + 1]!];
      this.quad(a[0]![0]!, a[0]![1]!, b[0]![1]!, b[0]![0]!);
      this.quad(a[1]![1]!, a[1]![0]!, b[1]![0]!, b[1]![1]!);
    }
  }

  private band(
    a: OutlinePoint[],
    b: OutlinePoint[],
    za: number,
    zb: number,
    [out, up]: [number, number],
    skin: Skin,
    bounds: Rect,
    [low, high]: [number, number],
  ) {
    const row = (ring: OutlinePoint[], z: number, shade: number) =>
      ring.map((p) => this.planar(p, z, [p.nx * out, p.ny * out, up], skin, bounds, shade));
    const ra = row(a, za, low);
    const rb = row(b, zb, high);
    for (let k = 0; k < a.length; k++) {
      const n = (k + 1) % a.length;
      if (!apart(a[k]!, a[n]!)) continue;
      this.quad(ra[k]!, ra[n]!, rb[n]!, rb[k]!);
    }
  }

  private cap(ring: OutlinePoint[], z: number, dir: 1 | -1, skin: Skin, bounds: Rect) {
    const edge = ring
      .filter((p, k) => apart(p, ring[(k + 1) % ring.length]!))
      .map((p) => this.planar(p, z, [0, 0, dir], skin, bounds, 1));
    for (let k = 1; k < edge.length - 1; k++) {
      const [b, c] = dir === 1 ? [k, k + 1] : [k + 1, k];
      this.index.push(edge[0]!, edge[b]!, edge[c]!);
    }
  }

  private quad(a: number, b: number, c: number, d: number) {
    this.index.push(a, b, c, a, c, d);
  }

  private planar(p: Point, z: number, n: Triple, skin: Skin, bounds: Rect, shade: number) {
    const across = (p.x - bounds.x) / bounds.w;
    const u = (skin.mirror ? -across : across) + 0.5;
    const v = (p.y - bounds.y) / bounds.h + 0.5;
    const [s, t] = skin.quarter ? [v, 1 - u] : [u, v];
    return this.vertex([p.x, p.y, z], n, skin, s, t, shade);
  }

  private vertex(p: Triple, n: Triple, skin: Skin, u: number, v: number, shade: number): number {
    // Half a turn about the upright axis: from the back view to the front.
    this.positions.push(-p[0], p[1], -p[2]);
    this.normals.push(-n[0], n[1], -n[2]);
    const { x, y, w, h } = skin.patch;
    // Keep a pixel clear of the neighbouring tile.
    const px = Math.min(Math.max(x + u * w, x + 1), x + w - 1);
    const py = Math.min(Math.max(y + (1 - v) * h, y + 1), y + h - 1);
    this.uvs.push(px / SIZE, 1 - py / SIZE);
    const c = colourOf(skin.tint);
    this.colours.push(c.r * shade, c.g * shade, c.b * shade);
    return this.positions.length / 3 - 1;
  }
}

/* ------------------------------------------------------------------- chips */

export interface Package extends Rect {
  tile: Tile;
  /** Height above the board. */
  high: number;
}
/** Chips that share one metal shield. The rectangle is the shield. */
export interface Can extends Rect {
  chips: Package[];
}

const log2 = Math.log2;

/** Boards and parts of the first touchscreen years are larger and more colourful. */
export function era(design: PhoneDesign) {
  const { year } = design;
  return {
    old: year < 2012,
    mask: year < 2009 ? '#1f7040' : year < 2012 ? '#1b55a0' : year < 2017 ? '#115046' : '#12333f',
    /** Size of the small parts against today's. */
    coarse: year < 2009 ? 1.45 : year < 2012 ? 1.3 : year < 2017 ? 1.12 : 1,
  };
}

function packages(design: PhoneDesign): Package[][] {
  const chip = pick(catalog.chips, design.inside.chip);
  const modem = pick(catalog.modems, design.inside.modem);
  const make = (t: Tile, w: number, h: number, high: number) => ({
    x: 0,
    y: 0,
    w,
    h,
    tile: t,
    high,
  });
  const tier = { budget: 10.4, mid: 11.6, flagship: 13 }[chip.tier ?? 'mid'];
  const core = tier + Math.min(chip.power * 0.16, 2.2) + (chip.node >= 40 ? 0.8 : 0);
  const ram = 6.6 + 1.02 * log2(design.inside.ram * 8 + 1);
  const disk = 8 + 0.5 * log2(design.inside.storage * 2);
  const radio = 6.6 + modem.generation * 0.62;
  const groups = [
    [make('soc', core, core * 0.94, 1), make('ram', ram, ram * 1.1, 0.8)],
    [make('storage', disk, disk * 1.12, 0.9)],
    [
      make('modem', radio, radio, 0.8),
      ...Array.from({ length: modem.generation >= 5 ? 3 : 2 }, () => make('radio', 4.4, 4.4, 0.6)),
    ],
    [make('power', 7.4, 5.4, 0.7), make('radio', 3.6, 3.6, 0.6)],
  ];
  return groups;
}

/** Lines chips up in a row or a column and measures the shield they need. */
function shielded(chips: Package[], upright: boolean, shrink: number): Can {
  const gap = 1.1;
  const edge = 1.5;
  const small = chips.map((c) => ({ ...c, w: c.w * shrink, h: c.h * shrink }));
  // Little chips stack two high beside the large one.
  const [first, ...rest] = small;
  const big = rest.filter((c) => c.tile !== 'radio');
  const little = rest.filter((c) => c.tile === 'radio');
  const line: Package[][] = [[first!], ...big.map((c) => [c])];
  for (let i = 0; i < little.length; i += 2) line.push(little.slice(i, i + 2));
  const along = upright ? 'h' : 'w';
  const across = upright ? 'w' : 'h';
  const span = (stack: Package[], side: 'w' | 'h') =>
    side === along
      ? Math.max(...stack.map((c) => c[side]))
      : stack.reduce((sum, c) => sum + c[side], (stack.length - 1) * gap);
  const long = line.reduce((sum, s) => sum + span(s, along), (line.length - 1) * gap);
  const wide = Math.max(...line.map((s) => span(s, across)));
  let at = -long / 2;
  for (const stack of line) {
    const size = span(stack, along);
    let over = -span(stack, across) / 2;
    for (const c of stack) {
      const [p, q] = [at + size / 2, over + c[across] / 2];
      [c.x, c.y] = upright ? [q, -p] : [p, q];
      over += c[across] + gap;
    }
    at += size + gap;
  }
  const [w, h] = upright ? [wide, long] : [long, wide];
  return { x: 0, y: 0, w: w + edge * 2, h: h + edge * 2, chips: small };
}

const moved = (can: Can, to: Rect): Can => ({
  ...to,
  chips: can.chips.map((c) => ({ ...c, x: c.x + to.x, y: c.y + to.y })),
});

/* -------------------------------------------------------------- floor plan */

interface Small extends Rect {
  tile: 'capacitor' | 'capacitorDark' | 'resistor' | 'inductor';
}

export interface BoardRequest {
  design: PhoneDesign;
  add: Rect[];
  cut: Rect[];
  /** Distance of a point from the inner wall of the phone. */
  inset: (p: Point) => number;
  /** Radius of the board where it follows the corner of the phone. */
  corner: number;
  /** Moves a point that would poke through the corner of the phone back inside. */
  tuck: (p: Point) => Point;
  tile: 'board' | 'subBoard';
  chips: boolean;
  screws: Point[];
  /** Points that would like a connector nearby, such as cameras. */
  wants: Point[];
  /** Where the SIM reader would like to be. */
  sim: Point | null;
  /** Areas used by other parts that sit on the board. */
  taken: Rect[];
}
export interface Board extends BoardRequest {
  /** Separate pieces, each with its edge first and then its holes. */
  pieces: Point[][][];
  bounds: Rect;
  cans: Can[];
  /** Chips and small parts on the side facing the screen. */
  under: { cans: Can[]; small: Small[] };
  /** One connector for each entry of `wants`, in the same order. Null when there is no room. */
  given: (Rect | null)[];
  reader: Rect | null;
  small: Small[];
}

const PLUG = { w: 7, h: 2.5 };

/** Tries every place on a fine grid and keeps the one with the lowest score. */
export function settle(
  w: number,
  h: number,
  area: Rect,
  fits: (r: Rect) => boolean,
  score: (r: Rect) => number,
): Rect | null {
  let best: Rect | null = null;
  let low = Infinity;
  for (let x = area.x - area.w / 2 + w / 2; x <= area.x + area.w / 2 - w / 2; x += 1)
    for (let y = area.y - area.h / 2 + h / 2; y <= area.y + area.h / 2 - h / 2; y += 1) {
      const r = { x, y, w, h };
      const s = score(r);
      if (s < low && fits(r)) [best, low] = [r, s];
    }
  return best;
}

export function planBoard(q: BoardRequest): Board {
  const usual = arrange(q, true);
  if (!q.chips || usual.cans.length > 1) return usual;
  // The main chip matters more than the SIM reader and the camera connectors.
  const chipsFirst = arrange(q, false);
  return chipsFirst.cans.length > usual.cans.length ? chipsFirst : usual;
}

function arrange(q: BoardRequest, readerFirst: boolean): Board {
  const bounds = around(q.add);
  const taken = [...q.taken, ...q.screws.map((p) => ({ ...p, w: 4.4, h: 4.4 }))];
  const onBoard = (r: Rect, margin: number) =>
    !q.cut.some((c) => overlaps(c, r, margin)) &&
    corners(r).every((p) => q.add.some((a) => holds(a, p, margin)) && q.inset(p) >= margin);
  const free = (r: Rect, gap: number) => !taken.some((t) => overlaps(t, r, gap)) && onBoard(r, 0.8);
  const near = (p: Point) => (r: Rect) => Math.hypot(r.x - p.x, r.y - p.y);

  const placeChips = () => {
    if (!q.chips) return { cans: [], left: [] };
    const placed = placeCans(q.design, bounds, free);
    taken.push(...placed.cans);
    return placed;
  };
  const early = readerFirst ? null : placeChips();
  const reader = q.sim ? placeReader(q.design, q.sim, bounds, free) : null;
  if (reader) taken.push(reader);
  const given = q.wants.map((p) => {
    const spot = settle(PLUG.w, PLUG.h, bounds, (r) => free(r, 0.6), near(p));
    if (spot) taken.push(spot);
    return spot;
  });
  const { cans, left } = early ?? placeChips();
  const loops = trace(q.add, q.cut).map((loop) =>
    soften(loop, (p) => (q.inset(p) < -0.2 ? q.corner : 0.9)).map(q.tuck),
  );
  const clear = (r: Rect) => !taken.some((t) => overlaps(t, r, 0.45)) && onBoard(r, 0.5);
  return {
    ...q,
    pieces: piecesOf(loops),
    bounds,
    cans,
    under: q.chips ? planUnder(q.design, bounds, onBoard, left) : { cans: [], small: [] },
    given,
    reader,
    small: scatter(q.design, bounds, clear, cans),
  };
}

/** The far side carries the chips that did not fit, and more small parts. */
function planUnder(
  design: PhoneDesign,
  bounds: Rect,
  onBoard: (r: Rect, margin: number) => boolean,
  left: Package[][],
): Board['under'] {
  let cans: Can[] = [];
  // On a small board the chips are packed closer before one is left out.
  for (const shrink of [1, 0.85, 0.7, 0.58, 0.5]) {
    const packed = packUnder(left, shrink, bounds, onBoard);
    if (packed.length > cans.length) cans = packed;
    if (cans.length === left.length) break;
  }
  const clear = (r: Rect) => !cans.some((c) => overlaps(c, r, 0.6)) && onBoard(r, 0.6);
  return { cans, small: scatter(design, bounds, clear, []) };
}

function packUnder(
  left: Package[][],
  shrink: number,
  bounds: Rect,
  onBoard: (r: Rect, margin: number) => boolean,
): Can[] {
  const cans: Can[] = [];
  const middle = (r: Rect) => Math.hypot(r.x - bounds.x, r.y - bounds.y);
  for (const chips of left) {
    const fits = (r: Rect) => onBoard(r, 0.8) && !cans.some((c) => overlaps(c, r, 0.8));
    for (const upright of [false, true]) {
      const can = shielded(chips, upright, shrink);
      const spot = settle(can.w, can.h, bounds, fits, middle);
      if (!spot) continue;
      cans.push(moved(can, spot));
      break;
    }
  }
  return cans;
}

/** Puts each hole with the edge around it. */
function piecesOf(loops: Point[][]): Point[][][] {
  const area = (loop: Point[]) => ShapeUtils.area(loop.map((p) => new Vector2(p.x, p.y)));
  const edges = loops.filter((l) => area(l) > 0);
  const holes = loops.filter((l) => area(l) <= 0);
  return edges.map((edge) => [edge, ...holes.filter((h) => surrounds(edge, h[0]!))]);
}

function surrounds(loop: Point[], p: Point): boolean {
  return loop.reduce((inside, a, i) => {
    const b = loop[(i + 1) % loop.length]!;
    const crosses =
      a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x);
    return crosses ? !inside : inside;
  }, false);
}

/** A slot for a card is large, and larger still on older phones. */
function placeReader(
  design: PhoneDesign,
  wish: Point,
  bounds: Rect,
  free: (r: Rect, gap: number) => boolean,
): Rect | null {
  const [w, h] = era(design).old ? [23, 17] : [12.6, 11.4];
  const fits = (r: Rect) => free(r, 0.7);
  const score = (r: Rect) => Math.hypot(r.x - wish.x, r.y - wish.y);
  return settle(w, h, bounds, fits, score) ?? settle(h, w, bounds, fits, score);
}

/** Packs the shields. The least important move to the other side when space runs out. */
function placeCans(
  design: PhoneDesign,
  bounds: Rect,
  free: (r: Rect, gap: number) => boolean,
): { cans: Can[]; left: Package[][] } {
  const [core, ...others] = packages(design);
  const together = [core!, ...others];
  const alone = [core!.slice(0, 1), core!.slice(1), ...others];
  const top = bounds.y + bounds.h / 2;
  // Lose a shield before shrinking the chips, but not so many that the board looks bare.
  const tries = [
    [4, 1],
    [3, 1],
    [4, 0.92],
    [3, 0.92],
    [2, 1],
    [2, 0.85],
    [1, 1],
    [1, 0.85],
    // The main chip by itself.
    [1, 1, alone],
    [1, 0.8, alone],
  ] as const;
  for (const [keep, shrink, groups = together] of tries) {
    const cans: Can[] = [];
    for (const chips of groups.slice(0, keep)) {
      const spots = [false, true].flatMap((upright) => {
        const can = shielded(chips, upright, shrink);
        const fits = (r: Rect) => free(r, 0.7) && !cans.some((c) => overlaps(c, r, 0.7));
        const spot = settle(can.w, can.h, bounds, fits, (r) => top - r.y + Math.abs(r.x) * 0.2);
        return spot ? [{ can: moved(can, spot), cost: top - spot.y + spot.h * 0.6 }] : [];
      });
      if (!spots.length) break;
      cans.push(spots.sort((a, b) => a.cost - b.cost)[0]!.can);
    }
    if (cans.length < keep) continue;
    const stretched = cans.map((c, i) =>
      stretch(c, (r) => free(r, 0.7) && !cans.some((o, j) => j !== i && overlaps(o, r, 0.7))),
    );
    // Stretching one at a time could make two of them meet.
    const safe = stretched.map((c, i) =>
      stretched.some((o, j) => j < i && overlaps(o, c, 0.6)) ? cans[i]! : c,
    );
    return { cans: safe, left: groups.slice(keep) };
  }
  return { cans: [], left: together };
}

/** Shields fill the space around them a little, as real ones do. */
function stretch(can: Can, fits: (r: Rect) => boolean): Can {
  let r: Rect = can;
  for (const [sx, sy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const)
    for (let i = 0; i < 5; i++) {
      const step = 0.5;
      const next = {
        x: r.x + (sx * step) / 2,
        y: r.y + (sy * step) / 2,
        w: r.w + Math.abs(sx) * step,
        h: r.h + Math.abs(sy) * step,
      };
      if (!fits(next)) break;
      r = next;
    }
  return { ...can, ...r };
}

/** Rows of tiny capacitors, resistors and coils in whatever space is left. */
function scatter(
  design: PhoneDesign,
  bounds: Rect,
  free: (r: Rect) => boolean,
  cans: Can[],
): Small[] {
  const { coarse } = era(design);
  const roll = dice(7);
  const parts: Small[] = [];
  const block = 5.2;
  const clear = (r: Rect) => {
    const can = cans.find((c) => holds(c, r, 0));
    if (!can) return free(r);
    return (
      corners(r).every((p) => holds(can, p, 0.6)) && !can.chips.some((c) => overlaps(c, r, 0.35))
    );
  };
  for (let bx = bounds.x - bounds.w / 2; bx < bounds.x + bounds.w / 2; bx += block)
    for (let by = bounds.y - bounds.h / 2; by < bounds.y + bounds.h / 2; by += block) {
      const upright = roll() > 0.5;
      const filled = 0.35 + roll() * 0.6;
      const coil = roll() > 0.8;
      const [long, wide] = coil ? [2.3 * coarse, 1.7 * coarse] : [1.25 * coarse, 0.66 * coarse];
      const [w, h] = upright ? [wide, long] : [long, wide];
      const kind = roll();
      for (let x = bx + w / 2; x < bx + block - 0.3; x += w + 0.42)
        for (let y = by + h / 2; y < by + block - 0.3; y += h + 0.42) {
          const r = { x, y, w, h };
          if (roll() > filled || !clear(r)) continue;
          const t = coil
            ? 'inductor'
            : kind < 0.45
              ? 'capacitor'
              : kind < 0.7
                ? 'capacitorDark'
                : 'resistor';
          parts.push({ ...r, tile: t });
        }
    }
  return parts;
}

/* ---------------------------------------------------------------- painting */

const lighter = (hex: string, by: number) =>
  `#${new Color(hex).offsetHSL(0, 0, by).getHexString()}`;

/** Solder mask, copper tracks, gold pads and print, under the real parts. */
export function paintBoard(a: Atlas, b: Board) {
  const { mask, old } = era(b.design);
  const patch = fit(TILES[b.tile], b.bounds.w, b.bounds.h);
  const scale = patch.w / b.bounds.w;
  const left = b.bounds.x - b.bounds.w / 2;
  const top = -(b.bounds.y + b.bounds.h / 2);
  const roll = dice(31);
  const body: Ink = { colour: mask, rough: 0.42, high: 0.45 };
  const track: Ink = { colour: lighter(mask, 0.13), rough: 0.36, high: 0.56 };
  const print: Ink = { colour: '#dfe6e4', rough: 0.7, high: 0.55 };
  a.on(patch, scale, left, top, () => {
    a.fill(body);
    // Areas of copper under the mask.
    for (let i = 0; i < 16; i++) {
      const w = 6 + roll() * 18;
      const h = 4 + roll() * 12;
      const x = left + roll() * b.bounds.w - w / 2;
      const y = top + roll() * b.bounds.h - h / 2;
      a.box(x, y, w, h, { ...body, colour: lighter(mask, 0.05), high: 0.5 }, 0.8);
    }
    for (const can of b.cans) for (const c of can.chips) tracks(a, c, track, roll);
    if (!b.cans.length) tracks(a, { ...b.bounds, w: 16, h: 6 }, track, roll);
    stitches(a, b);
    for (const p of b.screws) {
      a.dot(p.x, -p.y, 2, GOLD);
      a.dot(p.x, -p.y, 0.9, { colour: '#1a1a1a', rough: 0.8, high: 0.2 });
    }
    for (const c of b.cans) {
      a.shade(c.x - c.w / 2, -c.y - c.h / 2, c.w, c.h, 1.4, 0.55);
      a.box(c.x - c.w / 2, -c.y - c.h / 2, c.w, c.h, { ...body, colour: lighter(mask, 0.03) }, 0.8);
      for (const chip of c.chips) tracks(a, chip, track, roll, 2);
      a.frame(c.x - c.w / 2 + 0.3, -c.y - c.h / 2 + 0.3, c.w - 0.6, c.h - 0.6, 0.6, GOLD, 0.7);
      for (const p of c.chips) {
        a.shade(p.x - p.w / 2, -p.y - p.h / 2, p.w, p.h, 1.1, 0.8);
        a.box(
          p.x - p.w / 2 - 0.25,
          -p.y - p.h / 2 - 0.25,
          p.w + 0.5,
          p.h + 0.5,
          { colour: '#0b0e10', rough: 0.3 },
          0.3,
        );
      }
    }
    for (const r of [...b.given, b.reader, ...b.taken]) {
      if (!r) continue;
      a.shade(r.x - r.w / 2, -r.y - r.h / 2, r.w, r.h, 1, 0.7);
      a.frame(r.x - r.w / 2 - 0.4, -r.y - r.h / 2 - 0.4, r.w + 0.8, r.h + 0.8, 0.14, print);
    }
    for (const s of b.small) {
      a.box(
        s.x - s.w / 2 - 0.14,
        -s.y - s.h / 2 - 0.14,
        s.w + 0.28,
        s.h + 0.28,
        { ...TIN, colour: '#8f9aa0' },
        0.1,
      );
    }
    labels(a, b, print, old);
  });
}

/** Bundles of fine tracks leaving a chip, each with a bend at 45 degrees. */
function tracks(a: Atlas, r: Rect, ink: Ink, roll: () => number, reach = 9) {
  const step = 0.42;
  for (const [sx, sy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    const side = sx ? r.h : r.w;
    const count = Math.floor((side * (0.35 + roll() * 0.45)) / step);
    const from = -side / 2 + roll() * (side - count * step);
    const straight = 0.6 + roll() * reach * 0.4;
    const bend = (roll() - 0.5) * reach;
    const rest = roll() * reach;
    for (let i = 0; i < count; i++) {
      const o = from + i * step;
      // Outer tracks bend later, so the bundle keeps its spacing.
      const turn = straight + (bend > 0 ? count - i : i) * step * 0.41;
      const end = turn + Math.abs(bend) + rest;
      const at = (out: number, along: number) => ({
        x: r.x + sx * (r.w / 2 + out) + (sx ? 0 : along),
        y: -(r.y + sy * (r.h / 2 + out) + (sx ? along : 0)),
      });
      a.line(
        [at(0, o), at(turn, o), at(turn + Math.abs(bend), o + bend), at(end, o + bend)],
        0.15,
        ink,
      );
      const last = at(end, o + bend);
      if (i % 2 === 0) a.dot(last.x, last.y, 0.2, GOLD);
    }
  }
}

/** Gold dots sewn along the edge of the board, and a bright edge. */
function stitches(a: Atlas, b: Board) {
  for (const loop of b.pieces.flat())
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length]!;
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      const [nx, ny] = [-(q.y - p.y) / (len || 1), (q.x - p.x) / (len || 1)];
      const flip = [p, q].map((t) => ({ x: t.x + nx * 0.18, y: -(t.y + ny * 0.18) }));
      a.line(flip, 0.36, { ...GOLD, colour: '#b98f45', rough: 0.45 });
      for (let d = 0.6; d < len; d += 1.3) {
        const t = d / len;
        a.dot(p.x + (q.x - p.x) * t + nx * 0.85, -(p.y + (q.y - p.y) * t + ny * 0.85), 0.2, GOLD);
      }
    });
}

function labels(a: Atlas, b: Board, print: Ink, old: boolean) {
  const { x, y, w, h } = b.bounds;
  const name = b.design.name.toUpperCase();
  const words = b.chips ? `${name}  MAIN  REV C` : `${name}  LOWER  REV B`;
  const base = { x: x + 7 - w / 2, y: -(y - h / 2) - 1.5 };
  a.text(words, base.x, base.y, 0.85, print, { weight: 600, space: 0.06 });
  a.text(`${b.design.year}-${old ? '08' : '14'}`, x + w / 2 - 12, base.y, 0.85, print, {
    weight: 600,
  });
  b.small.forEach((s, i) => {
    if (i % 9 === 0)
      a.text(`${s.tile === 'resistor' ? 'R' : 'C'}${100 + i}`, s.x + 0.9, -s.y, 0.55, print);
  });
}

/** A maker's mark, drawn in a box one unit across. */
export function makerMark(c: Context, maker: string) {
  const shape = (draw: () => void) => {
    c.beginPath();
    draw();
    c.fill();
  };
  const poly = (...p: number[]) => {
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!);
    c.closePath();
  };
  const marks: Record<string, () => void> = {
    // Two pillars and a lintel.
    Halden: () => {
      shape(() => c.rect(0.05, 0.05, 0.24, 0.9));
      shape(() => c.rect(0.71, 0.05, 0.24, 0.9));
      shape(() => poly(0.36, 0.3, 0.64, 0.42, 0.64, 0.7, 0.36, 0.58));
    },
    // An anvil.
    Tolvane: () => {
      shape(() =>
        poly(
          0,
          0.12,
          1,
          0.12,
          0.86,
          0.42,
          0.62,
          0.48,
          0.62,
          0.62,
          0.38,
          0.62,
          0.38,
          0.48,
          0.18,
          0.42,
        ),
      );
      shape(() => poly(0.2, 0.72, 0.8, 0.72, 0.92, 0.92, 0.08, 0.92));
    },
    // A lamp with rays.
    Lucerna: () => {
      shape(() => c.arc(0.5, 0.62, 0.24, 0, Math.PI * 2));
      for (const t of [-1.15, -0.58, 0, 0.58, 1.15]) {
        c.save();
        c.translate(0.5, 0.62);
        c.rotate(t);
        c.fillRect(-0.05, -0.6, 0.1, 0.26);
        c.restore();
      }
    },
    // A bird in flight.
    Quillon: () => {
      shape(() => poly(0, 0.22, 0.5, 0.5, 0.5, 0.78));
      shape(() => poly(1, 0.22, 0.5, 0.5, 0.5, 0.78));
    },
    // Three rising arcs.
    Eastmere: () => {
      c.lineWidth = 0.13;
      for (const r of [0.2, 0.46, 0.72]) {
        c.beginPath();
        c.arc(0.12, 0.88, r, -Math.PI / 2, 0);
        c.stroke();
      }
    },
    // A fish.
    Shorewell: () => {
      shape(() => c.ellipse(0.4, 0.5, 0.38, 0.25, 0, 0, Math.PI * 2));
      shape(() => poly(0.7, 0.5, 1, 0.24, 1, 0.76));
    },
  };
  (marks[maker] ?? marks.Quillon!)();
}

const EPOXY: Ink = { colour: '#17181b', rough: 0.5, high: 0.5 };
const ETCH: Ink = { colour: '#a9adb0', rough: 0.62, high: 0.4 };
const FAINT: Ink = { ...ETCH, colour: '#6e7275' };

/** Memory sizes are kept in gigabytes. */
const capacity = (gb: number) =>
  gb < 1 ? `${gb * 1024} MB` : gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`;

export function paintChips(a: Atlas, design: PhoneDesign) {
  const chip = pick(catalog.chips, design.inside.chip);
  const modem = pick(catalog.modems, design.inside.modem);
  const all = packages(design).flat();
  const code = `${chip.id.slice(0, 2).toUpperCase()}${chip.node}${chip.cores}`;
  const face = (t: Tile, draw: (w: number, h: number) => void) => {
    const p = all.find((c) => c.tile === t)!;
    const patch = TILES[t];
    // Work in tenths of the package width, whatever its real size.
    const h = (10 * p.h) / p.w;
    a.on(patch, patch.w / 10, 0, 0, () => {
      a.fill(EPOXY);
      a.frame(0.12, 0.12, 9.76, (patch.h / patch.w) * 10 - 0.24, 0.12, {
        ...EPOXY,
        colour: '#2b2d31',
      });
      draw(10, h);
    });
  };
  // Tiles are stretched over the package, so letters are laid out on the tile.
  const line = (words: string, y: number, size: number, ink = ETCH, weight = 600) =>
    a.text(words, 0.9, y, size, ink, { weight, max: 8.2 });
  face('soc', () => {
    a.ink(ETCH, (c) => {
      c.save();
      c.translate(0.95, 0.95);
      c.scale(2.5, 2.5);
      makerMark(c, chip.maker);
      c.restore();
    });
    a.dot(9, 0.95, 0.28, FAINT);
    a.text(chip.maker.toUpperCase(), 0.95, 5.05, 0.78, ETCH, { weight: 600, space: 0.12, max: 8 });
    a.text(chip.name, 0.9, 7.1, 1.75, ETCH, { weight: 700, max: 8.2 });
    a.text(`${code}  ${design.year % 100}14  ${chip.node} nm`, 0.95, 8.75, 0.72, FAINT, { max: 8 });
  });
  face('ram', () => {
    line(capacity(design.inside.ram), 3.4, 1.9, ETCH, 700);
    line('MEMORY', 4.9, 0.85);
    line(`M${Math.round(design.inside.ram * 8)}G-${design.year % 100}K`, 9.2, 0.85, FAINT);
    line('A72 0418', 10.4, 0.85, FAINT);
    a.dot(9, 0.95, 0.28, FAINT);
  });
  face('storage', () => {
    line(capacity(design.inside.storage), 3.4, 1.9, ETCH, 700);
    line('STORAGE', 4.9, 0.85);
    line(`F${Math.round(design.inside.storage * 2)}-${design.year % 100}B`, 9.2, 0.85, FAINT);
    line('T09 2231', 10.4, 0.85, FAINT);
    a.dot(9, 0.95, 0.28, FAINT);
  });
  face('modem', () => {
    line(`${Math.floor(modem.generation)}G`, 4.6, 2.9, ETCH, 700);
    line('MODEM', 6.6, 1.15);
    line('X510 07', 8.8, 1, FAINT);
  });
  face('radio', () => {
    line('RF', 4.6, 2.6, FAINT, 700);
    line('77 31', 7.4, 1.6, FAINT);
  });
  face('power', () => {
    line('POWER', 3, 1.5, FAINT, 700);
    line('P81 226', 5.2, 1.2, FAINT);
  });
}

/** Parts every board shares: shields, connectors, passives and screws. */
export function paintParts(a: Atlas) {
  const steel: Ink = { colour: '#c9c7c0', rough: 0.36, metal: 1 };
  const low: Ink = { ...steel, colour: '#b3b1aa', high: 0.2 };
  for (const [name, w, h] of [
    ['canMarked', 22, 16.25],
    ['canPlain', 18, 13.2],
  ] as const) {
    a.on(TILES[name], TILES[name].w / w, 0, 0, () => {
      a.fill(steel);
      a.frame(1.1, 1.1, w - 2.2, h - 2.2, 0.25, low, 0.8);
      for (let x = 2; x < w - 1; x += 1.8) for (const y of [0.5, h - 0.5]) a.dot(x, y, 0.22, low);
    });
    a.grain(TILES[name], 700, 60, 0.03, 5);
  }
  a.on(TILES.canMarked, 8, 0, 0, () => {
    a.box(12.6, 9, 7, 4.6, { colour: '#f1efe8', rough: 0.6, high: 0.6 }, 0.3);
    const roll = dice(4);
    for (let i = 0; i < 64; i++)
      if (roll() > 0.45)
        a.box(13.1 + (i % 8) * 0.42, 9.5 + Math.floor(i / 8) * 0.42, 0.42, 0.42, {
          colour: '#17171a',
          rough: 0.6,
          high: 0.6,
        });
    for (let i = 0; i < 4; i++)
      a.box(17, 9.7 + i * 0.95, 2, 0.4, { colour: '#3a3a3e', rough: 0.6, high: 0.6 });
  });

  a.on(TILES.pins, 10, 0, 0, () => {
    a.fill({ colour: '#1b1c1f', rough: 0.5 });
    a.box(1, 1.45, 8.4, 1.1, { colour: '#0c0d0f', rough: 0.6, high: 0.2 }, 0.2);
    for (let x = 0.7; x < 9.8; x += 0.62)
      for (const y of [0.45, 2.75]) a.box(x, y, 0.32, 0.8, GOLD);
    for (const x of [0, 10]) a.box(x, 0.4, 0.4, 3.2, TIN);
  });

  const passive = (t: Tile, body: Ink) => {
    const { w, h } = TILES[t];
    a.on(TILES[t], 1, 0, 0, () => {
      a.fill(body);
      a.box(0, 0, w * 0.24, h, TIN);
      a.box(w * 0.76, 0, w * 0.24, h, TIN);
    });
  };
  passive('capacitor', { colour: '#b08d62', rough: 0.45, high: 0.45 });
  passive('capacitorDark', { colour: '#6d5240', rough: 0.45, high: 0.45 });
  passive('resistor', { colour: '#1b1c20', rough: 0.4, high: 0.45 });
  a.on(TILES.inductor, 1, 0, 0, () => {
    a.fill({ colour: '#4a4d52', rough: 0.55, metal: 0.3 });
    a.box(8, 5, 24, 18, { colour: '#5d6066', rough: 0.5, metal: 0.4, high: 0.7 }, 4);
    a.box(0, 0, 5, 28, TIN);
    a.box(35, 0, 5, 28, TIN);
  });

  a.on(TILES.screw, 60, 0, 0, () => {
    a.fill({ colour: '#dcdde0', rough: 0.26, metal: 1 });
    a.frame(
      0.06,
      0.06,
      0.88,
      0.88,
      0.05,
      { colour: '#a5a7ab', rough: 0.35, metal: 1, high: 0.35 },
      0.44,
    );
    const slot: Ink = { colour: '#26272a', rough: 0.7, metal: 0.6, high: 0 };
    a.box(0.22, 0.42, 0.56, 0.16, slot, 0.03);
    a.box(0.42, 0.22, 0.16, 0.56, slot, 0.03);
  });
  a.on(TILES.sim, 6, 0, 0, () => {
    a.fill({ ...steel, colour: '#b9bbbd' });
    a.box(1.4, 1.6, 18.8, 11.8, { ...low, colour: '#94969a' }, 1);
    a.box(6, 4.2, 9.6, 6.6, { colour: '#17181b', rough: 0.6, high: 0.1 }, 0.8);
    for (let i = 0; i < 6; i++)
      a.box(7 + (i % 3) * 2.7, 5 + Math.floor(i / 3) * 2.8, 2, 2, GOLD, 0.3);
    a.text(
      'SIM',
      16.2,
      3.4 + 8.6,
      1.4,
      { colour: '#5a5c5f', rough: 0.6, metal: 1 },
      { weight: 600 },
    );
  });
}

/* ---------------------------------------------------------------- building */

const SHADE = '#5c5c60';

/** Adds a board and everything soldered to it. `z` is the face the parts stand on. */
export function buildBoard(
  out: Batch,
  shields: Batch,
  b: Board,
  z: number,
  thick: number,
  tall: number,
) {
  const { old, mask, coarse } = era(b.design);
  const patch = fit(TILES[b.tile], b.bounds.w, b.bounds.h);
  const plain = skin('satin', mask);
  for (const piece of b.pieces)
    out.sheet(piece, z - thick, z, { patch }, b.bounds, {
      side: skin('satin', lighter(mask, old ? 0.25 : 0.1)),
      floor: plain,
    });

  const can = (i: number) => ({ patch: i % 2 ? TILES.canPlain : TILES.canMarked });
  b.cans.forEach((c, i) => {
    fence(out, c, z, 0.55 * tall);
    for (const p of c.chips)
      out.block(p, z, z + p.high * tall, skin(p.tile), { bevel: 0.08, foot: 0.35 });
    shields.block(c, z + 0.5 * tall, z + 1.35 * tall, can(i), {
      radius: 0.9,
      bevel: 0.18,
      floor: skin('metal', SHADE),
      foot: 0.6,
    });
  });
  const back = z - thick;
  // Without lids: this side is only looked at when the board is turned over to show its chips.
  for (const c of b.under.cans) {
    fence(out, c, back - 0.55 * tall, 0.55 * tall, true);
    for (const p of c.chips)
      out.block(p, back - p.high * tall, back, skin('satin', '#17181b'), {
        floor: { ...skin(p.tile), mirror: true },
        foot: 1,
      });
  }
  for (const s of b.under.small) {
    const part = facing(s.tile, s);
    out.block(s, back - 0.4 * tall, back, part, { floor: part, foot: 1 });
  }

  for (const p of b.given) {
    if (!p) continue;
    out.block(p, z, z + 0.7 * tall, facing('pins', p), { bevel: 0.08, foot: 0.4 });
  }
  if (b.reader)
    out.block(b.reader, z, z + 1.25 * tall, facing('sim', b.reader), {
      radius: 0.6,
      bevel: 0.12,
    });
  for (const s of b.small) {
    const high = (s.tile === 'inductor' ? 0.8 : 0.5) * Math.sqrt(coarse) * tall;
    out.block(s, z, z + high, facing(s.tile, s), { foot: 0.45 });
  }
}

/** The low wall a shield clips on to. It stays on the board when the lid lifts. */
function fence(out: Batch, c: Rect, z: number, high: number, far = false) {
  const steel = skin('metal', '#c4c2bb');
  const style = far ? { floor: steel } : {};
  const thin = 0.3;
  for (const s of [1, -1]) {
    const x = c.x + s * (c.w / 2 - thin / 2 - 0.12);
    const y = c.y + s * (c.h / 2 - thin / 2 - 0.12);
    out.block({ x, y: c.y, w: thin, h: c.h - 0.9 }, z, z + high, steel, style);
    out.block({ x: c.x, y, w: c.w - 0.9, h: thin }, z, z + high, steel, style);
  }
}
