import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from 'three';

/**
 * Tiles of surface detail made in code: leather, wood, weave, brushed metal and
 * so on. Each tile repeats without a seam, has a real size in millimetres and is
 * made once, the first time something needs it. Grain always runs up the tile.
 */
export type GrainName =
  | 'blast'
  | 'brushed'
  | 'dimples'
  | 'flecks'
  | 'fibres'
  | 'flutes'
  | 'leather'
  | 'hide'
  | 'suede'
  | 'walnut'
  | 'birch'
  | 'bamboo'
  | 'cork'
  | 'twill'
  | 'forged'
  | 'weave'
  | 'denim'
  | 'linen'
  | 'felt'
  | 'slate';

export interface Grain {
  /** Which way the surface leans. */
  normal: DataTexture;
  /** Red: how light it is. Green: how rough. Blue: always full. */
  shade: DataTexture;
  /** Averages, so a tile never changes the overall colour or shine. */
  meanShade: number;
  meanRough: number;
}

/** One point of a surface. Height is in millimetres; shade and rough run 0 to 1. */
interface Point {
  height: number;
  shade: number;
  rough: number;
}
type Painter = (u: number, v: number, p: Point) => void;
interface Recipe {
  /** Pixels across. */
  size: number;
  /** Millimetres covered, across and up. */
  mm: [number, number];
  make(): Painter;
}

/** Repeatable random numbers from 0 to 1, so the same part always looks the same. */
export function random(seed: number): () => number {
  let a = seed * 0x9e3779b1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const wrap = (n: number, size: number) => ((n % size) + size) % size;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** 0 below `from`, 1 above `to`, smooth between. */
const ramp = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

type Field = (u: number, v: number) => number;

/** Smooth random values from 0 to 1 that repeat after `across` by `up` cells. */
function noise(seed: number, across: number, up: number): Field {
  const next = random(seed);
  const cells = Float32Array.from({ length: across * up }, next);
  return (u, v) => {
    const x = wrap(u * across, across);
    const y = wrap(v * up, up);
    const x0 = Math.floor(x) % across;
    const y0 = Math.floor(y) % up;
    const x1 = (x0 + 1) % across;
    const y1 = (y0 + 1) % up;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = cells[y0 * across + x0]!;
    const b = cells[y0 * across + x1]!;
    const c = cells[y1 * across + x0]!;
    const d = cells[y1 * across + x1]!;
    return a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy;
  };
}

/** Several layers of noise, each twice as fine and half as strong. */
function layered(seed: number, across: number, up: number, layers: number): Field {
  const fields = Array.from({ length: layers }, (_, i) =>
    noise(seed + i * 17, across << i, up << i),
  );
  const total = 2 - 2 ** (1 - layers);
  return (u, v) => fields.reduce((sum, f, i) => sum + f(u, v) / 2 ** i, 0) / total;
}

interface Cell {
  /** Distance to the nearest centre and to the next nearest, in cells. */
  near: number;
  next: number;
  /** A random number that belongs to the nearest cell. */
  id: number;
  /** From the nearest centre to here. */
  dx: number;
  dy: number;
}

/**
 * Scattered centres, for pebbles and flakes. `long` stretches each cell in a
 * direction of its own, which `dx` then runs along. The result is reused between calls.
 */
function cells(seed: number, across: number, up: number, long = 1): (u: number, v: number) => Cell {
  const next = random(seed);
  const points = Float32Array.from({ length: across * up * 3 }, next);
  const out: Cell = { near: 0, next: 0, id: 0, dx: 0, dy: 0 };
  return (u, v) => {
    const x = wrap(u, 1) * across;
    const y = wrap(v, 1) * up;
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    out.near = out.next = 9;
    for (let j = cy - 1; j <= cy + 1; j++) {
      for (let i = cx - 1; i <= cx + 1; i++) {
        const k = (wrap(j, up) * across + wrap(i, across)) * 3;
        let dx = x - i - points[k]!;
        let dy = y - j - points[k + 1]!;
        if (long > 1) {
          const turn = points[k + 2]! * 40;
          const [c, s] = [Math.cos(turn), Math.sin(turn)];
          [dx, dy] = [dx * c + dy * s, dy * c - dx * s];
        }
        const d = long > 1 ? Math.hypot(dx / long, dy * long) : Math.hypot(dx, dy);
        if (d < out.near) {
          out.next = out.near;
          out.near = d;
          out.id = points[k + 2]!;
          out.dx = dx;
          out.dy = dy;
        } else if (d < out.next) out.next = d;
      }
    }
    return out;
  };
}

/** Threads passing over and under each other. `over` says whether the upright one is on top. */
function threads(
  count: number,
  over: (i: number, j: number) => boolean,
  float: number,
  /** Height of the crown, in millimetres. */
  crown: number,
): (u: number, v: number) => { upright: boolean; height: number; across: number; tone: number } {
  const next = random(91);
  const tones = Float32Array.from({ length: count * 2 }, next);
  const out = { upright: false, height: 0, across: 0, tone: 0 };
  return (u, v) => {
    const x = wrap(u, 1) * count;
    const y = wrap(v, 1) * count;
    const i = Math.floor(x);
    const j = Math.floor(y);
    out.upright = over(i, j);
    const across = out.upright ? x - i : y - j;
    // How far along the visible stretch of thread this is.
    let start = 0;
    while (
      start < float &&
      over(out.upright ? i : i - start - 1, out.upright ? j - start - 1 : j) === out.upright
    )
      start++;
    const along = (start + (out.upright ? y - j : x - i)) / float;
    const round = Math.sqrt(Math.max(0, 1 - (across * 2 - 1) ** 2));
    const arch = Math.sin(Math.PI * clamp(along)) ** (1 / float);
    out.height = crown * round * (0.35 + 0.65 * arch);
    out.across = across;
    out.tone = tones[out.upright ? i : count + j]!;
    return out;
  };
}

/** Long lines of growth with a wandering path: `rings` across the tile, bent by `bend`. */
function growth(seed: number, rings: number, bend: number): Field {
  const arches = noise(seed, 2, 1);
  const wander = layered(seed + 5, 3, 2, 3);
  return (u, v) => u * rings + arches(u, v) * bend + wander(u, v) * bend * 0.35;
}

const recipes: Record<GrainName, Recipe> = {
  /** Fine, even grit: blasted metal, matte plastic, frosted glass. */
  blast: {
    size: 256,
    mm: [9, 9],
    make() {
      const fine = noise(1, 128, 128);
      const soft = noise(2, 56, 56);
      return (u, v, p) => {
        const h = fine(u, v) * 0.6 + soft(u, v) * 0.4;
        p.height = h * 0.03;
        p.shade = 1;
        p.rough = 0.86 + h * 0.14;
      };
    },
  },
  /** Long, fine scratches running up the tile. */
  brushed: {
    size: 512,
    mm: [22, 44],
    make() {
      const hair = noise(3, 256, 5);
      const line = noise(4, 120, 3);
      const band = noise(5, 34, 2);
      return (u, v, p) => {
        const h = hair(u, v) * 0.5 + line(u, v) * 0.35 + band(u, v) * 0.15;
        p.height = h * 0.03;
        p.shade = 0.8 + h * 0.2;
        p.rough = 0.7 + h * 0.3;
      };
    },
  },
  dimples: {
    size: 256,
    mm: [9, 9 * 0.866],
    make: () => (u, v, p) => {
      // Rows of six, every second row shifted by half a step.
      const y = v * 6;
      const row = Math.floor(y);
      const x = u * 6 + (row % 2) / 2;
      const d = Math.hypot(x - Math.floor(x) - 0.5, (y - row - 0.5) * 0.866);
      const bowl = 1 - ramp(0.16, 0.4, d);
      p.height = -bowl * 0.13;
      p.shade = 1 - bowl * 0.16;
      p.rough = 1;
    },
  },
  flecks: {
    size: 512,
    mm: [52, 52],
    make() {
      const big = cells(11, 26, 26);
      const small = cells(12, 60, 60);
      const grit = noise(13, 200, 200);
      return (u, v, p) => {
        const a = big(u, v);
        const light =
          a.id > 0.55 ? 1 - ramp(0.12, 0.2, Math.hypot(a.dx * 0.7, a.dy) + a.id * 0.05) : 0;
        const tone = a.id > 0.8 ? 1 : -1;
        const b = small(u, v);
        const dark = b.id > 0.6 ? 1 - ramp(0.1, 0.2, b.near) : 0;
        p.height = grit(u, v) * 0.012;
        p.shade = clamp(0.84 + light * tone * 0.16 - dark * 0.2);
        p.rough = 0.92 + grit(u, v) * 0.08;
      };
    },
  },
  /** Short glass fibres moulded into nylon. */
  fibres: {
    size: 256,
    mm: [14, 14],
    make() {
      const streak = noise(15, 26, 128);
      const cross = noise(16, 90, 40);
      return (u, v, p) => {
        const h = streak(u + v * 0.08, v) * 0.65 + cross(u, v) * 0.35;
        p.height = h * 0.035;
        p.shade = 0.88 + h * 0.12;
        p.rough = 0.85 + h * 0.15;
      };
    },
  },
  /** Soft ribs pressed into glass. */
  flutes: {
    size: 128,
    mm: [2.4, 2.4],
    make: () => (u, _v, p) => {
      p.height = Math.abs(Math.sin(Math.PI * u)) * 0.24;
      p.shade = 0.82 + 0.18 * Math.abs(Math.sin(Math.PI * u));
      p.rough = 1;
    },
  },
  leather: {
    size: 512,
    mm: [22, 22],
    make: () => pebbles(20, 0.2),
  },
  /** Smoother, tighter leather. */
  hide: {
    size: 512,
    mm: [16, 16],
    make: () => pebbles(26, 0.09),
  },
  suede: {
    size: 512,
    mm: [60, 60],
    make() {
      const nap = layered(24, 5, 4, 3);
      const fibre = noise(25, 256, 180);
      const fluff = noise(26, 110, 110);
      return (u, v, p) => {
        const f = fibre(u, v) * 0.6 + fluff(u, v) * 0.4;
        p.height = f * 0.09;
        p.shade = 0.62 + ramp(0.3, 0.7, nap(u, v)) * 0.22 + f * 0.16;
        p.rough = 1;
      };
    },
  },
  walnut: {
    size: 512,
    mm: [84, 190],
    make() {
      const ring = growth(31, 26, 5);
      const width = noise(36, 9, 2);
      const pore = noise(33, 256, 26);
      const tone = layered(34, 4, 2, 3);
      const hair = noise(35, 220, 8);
      return (u, v, p) => {
        const r = ring(u, v);
        const f = r - Math.floor(r);
        // Each ring darkens slowly, then ends sharply. Some rings hardly show.
        const late = ramp(0.2, 0.9, f) * (1 - ramp(0.9, 1, f)) * (0.35 + 0.65 * width(u, v));
        const pores = ramp(0.74, 0.9, pore(u, v)) * (0.35 + 0.65 * late);
        p.height = -pores * 0.05 - late * 0.008 + hair(u, v) * 0.008;
        p.shade = clamp(1 - late * 0.26 - pores * 0.3 - tone(u, v) * 0.24 - hair(u, v) * 0.12);
        p.rough = 0.86 + pores * 0.14;
      };
    },
  },
  birch: {
    size: 512,
    mm: [84, 190],
    make() {
      const ring = growth(41, 8, 5);
      const hair = noise(42, 256, 10);
      const flame = layered(43, 5, 14, 2);
      const fleck = cells(44, 60, 34);
      return (u, v, p) => {
        const r = ring(u, v);
        const late = ramp(0.55, 0.96, r - Math.floor(r)) * (1 - ramp(0.96, 1, r - Math.floor(r)));
        const c = fleck(u, v);
        const mark = c.id > 0.66 ? 1 - ramp(0.05, 0.16, Math.hypot(c.dx * 1.6, c.dy * 0.35)) : 0;
        p.height = -mark * 0.012 + hair(u, v) * 0.01;
        p.shade = 1 - late * 0.1 - mark * 0.2 - flame(u, v) * 0.08 - hair(u, v) * 0.07;
        p.rough = 0.9 + hair(u, v) * 0.1;
      };
    },
  },
  bamboo: {
    size: 512,
    mm: [84, 190],
    make() {
      const strips = 12;
      const next = random(51);
      const tones = Array.from({ length: strips }, () => [next(), next(), next()] as const);
      const hair = noise(52, 256, 7);
      const line = noise(53, 120, 3);
      return (u, v, p) => {
        const x = wrap(u, 1) * strips;
        const i = Math.floor(x);
        const [tone, first, second] = tones[i]!;
        const seam = 1 - ramp(0.0, 0.035, Math.min(x - i, 1 - x + i));
        const from = (at: number) => Math.abs(wrap(v - at + 0.5, 1) - 0.5);
        const gap = Math.min(from(first), from(second * 0.5 + first + 0.25));
        const node = (1 - ramp(0.001, 0.006, gap)) * 0.8 + (1 - ramp(0.004, 0.022, gap)) * 0.35;
        const fibre = hair(u, v) * 0.5 + line(u, v) * 0.5;
        p.height = -seam * 0.03 + node * 0.02 + fibre * 0.012;
        p.shade = 0.98 - tone * 0.11 - seam * 0.3 - node * 0.24 - ramp(0.45, 0.9, fibre) * 0.17;
        p.rough = 0.88 + fibre * 0.12;
      };
    },
  },
  cork: {
    size: 512,
    mm: [46, 46],
    make() {
      const grain = cells(61, 24, 24);
      const speck = cells(62, 46, 46);
      const warp = noise(63, 40, 40);
      const fine = noise(64, 150, 150);
      return (u, v, p) => {
        const push = warp(u, v) * 0.03;
        const g = grain(u + push, v - push);
        const edge = 1 - ramp(0.02, 0.16, g.next - g.near);
        const tone = g.id;
        const s = speck(u, v);
        const pit = s.id > 0.76 ? 1 - ramp(0.12, 0.3, s.near + fine(u, v) * 0.12) : 0;
        p.height = -edge * 0.05 - pit * 0.12 + fine(u, v) * 0.03;
        p.shade = clamp(0.98 - tone * 0.24 - edge * 0.12 - pit * 0.46 - fine(u, v) * 0.12);
        p.rough = 1;
      };
    },
  },
  /** Two over, two under: carbon fibre and aramid. */
  twill: {
    size: 512,
    mm: [16, 16],
    make() {
      const tows = threads(8, (i, j) => wrap(i + j, 4) < 2, 2, 0.16);
      const fibreU = noise(71, 200, 4);
      const fibreV = noise(72, 4, 200);
      return (u, v, p) => {
        const t = tows(u, v);
        const fibre = t.upright ? fibreU(u, v) : fibreV(u, v);
        const edge = ramp(0, 0.14, Math.min(t.across, 1 - t.across));
        p.height = t.height + fibre * 0.014;
        p.shade = (t.upright ? 0.95 : 0.6) * (0.55 + 0.45 * edge) * (0.82 + fibre * 0.18);
        p.rough = 0.8 + fibre * 0.2;
      };
    },
  },
  /** Chopped fibre pressed into shape: slivers lying every way, each with its own lines. */
  forged: {
    size: 512,
    mm: [58, 58],
    make() {
      const layers = [cells(81, 12, 12, 1.9), cells(82, 9, 9, 1.7), cells(83, 15, 15, 1.8)];
      const line = noise(84, 512, 1);
      const cloud = layered(85, 4, 4, 3);
      return (u, v, p) => {
        // Of three overlapping layers, the sliver lying highest is seen.
        let best = -1;
        let id = 0;
        let across = 0;
        for (const layer of layers) {
          const c = layer(u, v);
          const lift = wrap(c.id * 13.7, 1) + Math.max(0, 0.7 - c.near) * 0.5;
          if (lift <= best) continue;
          best = lift;
          id = c.id;
          across = c.dy;
        }
        const fibre = line(across * 0.16 + id, 0);
        p.height = across * (wrap(id * 5.1, 1) - 0.5) * 0.9 + fibre * 0.03;
        p.shade = clamp(0.24 + wrap(id * 7.3, 1) * 0.42 + fibre * 0.26 + (cloud(u, v) - 0.5) * 0.3);
        p.rough = 0.65 + wrap(id * 3.1, 1) * 0.35;
      };
    },
  },
  weave: {
    size: 512,
    mm: [13.6, 13.6],
    make() {
      const yarn = threads(16, (i, j) => (i + j) % 2 === 0, 1, 0.34);
      const twistU = noise(86, 128, 20);
      const twistV = noise(87, 20, 128);
      const wander = noise(104, 9, 9);
      return (u, v, p) => {
        // Yarn is never quite straight.
        const push = (wander(u, v) - 0.5) * 0.03;
        const t = yarn(u + push, v - push);
        const twist = t.upright ? twistU(u, v) : twistV(u, v);
        p.height = t.height * (0.85 + t.tone * 0.3) + twist * 0.05;
        p.shade = clamp((0.36 + t.height * 1.5) * (0.84 + t.tone * 0.16) + twist * 0.14);
        p.rough = 1;
      };
    },
  },
  /** Dark upright threads, with the pale cross threads showing on a slant. */
  denim: {
    size: 512,
    mm: [12.8, 12.8],
    make() {
      const yarn = threads(20, (i, j) => wrap(i + j, 4) !== 0, 3, 0.2);
      const fluff = noise(88, 180, 180);
      const slub = noise(89, 60, 3);
      return (u, v, p) => {
        const t = yarn(u, v);
        const base = t.upright ? 0.4 + slub(u, v) * 0.26 : 0.98;
        p.height = t.height + fluff(u, v) * 0.05;
        p.shade = clamp(base * (0.66 + t.height * 1.7) + (fluff(u, v) - 0.5) * 0.12);
        p.rough = 1;
      };
    },
  },
  linen: {
    size: 512,
    mm: [22, 22],
    make() {
      const yarn = threads(24, (i, j) => (i + j) % 2 === 0, 1, 0.16);
      const slubU = noise(93, 24, 4);
      const slubV = noise(94, 4, 24);
      return (u, v, p) => {
        const t = yarn(u, v);
        const slub = t.upright ? slubU(u, v) : slubV(u, v);
        p.height = t.height * (0.7 + slub * 0.6);
        p.shade = clamp(0.5 + t.height * 2 + slub * 0.24 - t.tone * 0.1);
        p.rough = 1;
      };
    },
  },
  felt: {
    size: 512,
    mm: [26, 26],
    make() {
      const hairs = [
        noise(95, 230, 46),
        noise(96, 46, 230),
        noise(100, 200, 70),
        noise(101, 70, 200),
      ];
      const blotch = layered(97, 9, 9, 3);
      const bend = noise(102, 14, 14);
      return (u, v, p) => {
        // Hairs lying every way, bent so they never line up.
        const push = (bend(u, v) - 0.5) * 0.1;
        let h = 0;
        for (let i = 0; i < 4; i++)
          h = Math.max(h, hairs[i]!(u + (i % 2 ? 0 : push), v + (i % 2 ? push : 0)) - i * 0.04);
        p.height = h * 0.16;
        p.shade = clamp(0.3 + h * 0.5 + blotch(u, v) * 0.2);
        p.rough = 1;
      };
    },
  },
  slate: {
    size: 512,
    mm: [80, 80],
    make() {
      const bed = layered(98, 2, 5, 6);
      const lift = layered(103, 5, 3, 4);
      const grit = noise(99, 256, 256);
      return (u, v, p) => {
        // Thin sheets that broke away unevenly, leaving low ledges.
        const h = bed(u, v) * 5 + lift(u, v) * 1.5;
        const ledge = h - Math.floor(h);
        p.height =
          (Math.floor(h) + ramp(0.84, 1, ledge)) * 0.16 + lift(u, v) * 0.7 + grit(u, v) * 0.04;
        p.shade = clamp(
          0.72 +
            (lift(u, v) - 0.5) * 0.3 +
            ledge * 0.12 +
            (bed(v, u) - 0.5) * 0.2 +
            grit(u, v) * 0.1,
        );
        p.rough = 0.88 + grit(u, v) * 0.12;
      };
    },
  },
};

function pebbles(count: number, depth: number): Painter {
  const pebble = cells(21, count, count);
  const warp = noise(22, count * 2, count * 2);
  const pore = noise(23, 200, 200);
  const crease = layered(27, 5, 4, 2);
  return (u, v, p) => {
    const push = (warp(u, v) - 0.5) * (0.9 / count);
    const c = pebble(u + push, v - push);
    // Round on top, falling away quickly into the creases.
    const top = 1 - (c.near / c.next) ** 3.2;
    const fold = 0.6 + 0.4 * crease(u, v);
    const pit = ramp(0.72, 0.95, pore(u, v)) * top;
    p.height = top * depth * fold * (0.75 + c.id * 0.5) - pit * 0.02;
    p.shade = clamp(0.62 + ramp(0, 0.55, top) * 0.34 + c.id * 0.04 - pit * 0.08);
    p.rough = 1 - top * 0.24;
  };
}

const made = new Map<GrainName, Grain>();

/** The tile with this name. Shared: never change or dispose it. */
export function grain(name: GrainName): Grain {
  let tile = made.get(name);
  if (!tile) {
    tile = bake(recipes[name]);
    made.set(name, tile);
  }
  return tile;
}

function bake({ size, mm, make }: Recipe): Grain {
  const paint = make();
  const heights = new Float32Array(size * size);
  const shade = new Uint8Array(size * size * 4);
  const point: Point = { height: 0, shade: 1, rough: 1 };
  let shades = 0;
  let roughs = 0;
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      paint(x / size, y / size, point);
      heights[i] = point.height;
      shades += point.shade;
      roughs += point.rough;
      shade[i * 4] = point.shade * 255;
      shade[i * 4 + 1] = point.rough * 255;
      shade[i * 4 + 2] = shade[i * 4 + 3] = 255;
    }
  }
  const repeat: [number, number] = [1 / mm[0], 1 / mm[1]];
  return {
    normal: tileTexture(normals(heights, size, mm), size, repeat),
    shade: tileTexture(shade, size, repeat),
    meanShade: shades / (size * size),
    meanRough: roughs / (size * size),
  };
}

/** Turns heights into the direction each pixel faces. */
function normals(heights: Float32Array, size: number, mm: [number, number]): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  const perX = size / mm[0] / 2;
  const perY = size / mm[1] / 2;
  for (let y = 0, i = 0; y < size; y++) {
    const up = ((y + 1) % size) * size;
    const down = ((y + size - 1) % size) * size;
    for (let x = 0; x < size; x++, i++) {
      const nx =
        (heights[y * size + ((x + size - 1) % size)]! - heights[y * size + ((x + 1) % size)]!) *
        perX;
      const ny = (heights[down + x]! - heights[up + x]!) * perY;
      const scale = 127.5 / Math.hypot(nx, ny, 1);
      out[i * 4] = 127.5 + nx * scale;
      out[i * 4 + 1] = 127.5 + ny * scale;
      out[i * 4 + 2] = 127.5 + scale;
      out[i * 4 + 3] = 255;
    }
  }
  return out;
}

/** Tiles use the second set of UVs, which is in millimetres (see `grainFlat`). */
function tileTexture(data: Uint8Array, size: number, repeat: [number, number]): DataTexture {
  const t = new DataTexture(
    data,
    size,
    size,
    RGBAFormat,
    UnsignedByteType,
    undefined,
    RepeatWrapping,
    RepeatWrapping,
    LinearFilter,
    LinearMipmapLinearFilter,
    8,
  );
  t.channel = 1;
  t.repeat.set(...repeat);
  t.generateMipmaps = true;
  t.userData.shared = true;
  t.needsUpdate = true;
  return t;
}
