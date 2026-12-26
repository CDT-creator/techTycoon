import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { random } from '../grain';
import { hash, tileNoise } from './noise';

/** Surface textures of paper and tray materials, drawn as tiles that repeat without a seam. */
export type Grain =
  | 'smooth'
  | 'tooth'
  | 'fibre'
  | 'fleck'
  | 'fleckLight'
  | 'weave'
  | 'cotton'
  | 'brushed'
  | 'mineral'
  | 'husk'
  | 'petals'
  | 'pulp'
  | 'foam'
  | 'velvet'
  | 'film';

/** One tile covers this many centimetres. The second set of UVs is in millimetres. */
export const TILE_CM = 5;
export const TILE_PX = 512;
const SIZE = TILE_PX;

export interface GrainTile {
  /** Relief, as a normal map, and the heights it was made from. */
  normal: Texture;
  heights: Float32Array;
  /** Coloured fibres and flecks on a clear ground, or null for even paper. */
  specks: HTMLCanvasElement | null;
  /** The same flecks on white, to lay over plain colour. */
  flecked: Texture | null;
}

type Height = (u: number, v: number) => number;

const HEIGHTS: Record<Grain, () => Height> = {
  smooth: () => tileNoise(128, 1),
  tooth: () => blend([tileNoise(160, 2), 0.7], [tileNoise(48, 3), 0.3]),
  fibre: () => blend([tileNoise(150, 4), 0.55], [tileNoise(24, 5, 200), 0.45]),
  fleck: () => blend([tileNoise(120, 6), 0.6], [tileNoise(32, 7), 0.4]),
  fleckLight: () => blend([tileNoise(140, 8), 0.7], [tileNoise(40, 9), 0.3]),
  weave,
  cotton: () => bent(blend([tileNoise(90, 10), 0.5], [tileNoise(36, 11), 0.5])),
  brushed: () => tileNoise(4, 12, 256),
  mineral: () => tileNoise(200, 13),
  husk: () => blend([tileNoise(200, 14, 20), 0.5], [tileNoise(120, 15), 0.5]),
  petals: () => bent(blend([tileNoise(26, 16), 0.6], [tileNoise(90, 17), 0.4])),
  pulp: () => bent(blend([tileNoise(44, 18), 0.6], [tileNoise(110, 19), 0.4])),
  foam: () => {
    const cells = tileNoise(110, 20);
    return (u, v) => Math.min(1, cells(u, v) * 1.9);
  },
  film: creases,
  velvet: () => blend([tileNoise(230, 21), 0.8], [tileNoise(9, 22), 0.9]),
};

function blend(...parts: [Height, number][]): Height {
  return (u, v) => parts.reduce((sum, [f, k]) => sum + f(u, v) * k, 0);
}

/** Pushes a pattern about, so the grid the noise is made on does not show. */
function bent(f: Height): Height {
  const [a, b] = [tileNoise(52, 26), tileNoise(52, 27)];
  return (u, v) => f(u + (a(u, v) - 0.5) * 0.03, v + (b(u, v) - 0.5) * 0.03);
}

/** Clear film pulled tight: nearly flat, with a few long straight creases. */
function creases(): Height {
  const next = random(24);
  const slack = tileNoise(5, 25);
  const lines = Array.from({ length: 13 }, () => {
    const angle = (next() - 0.5) * 1.1 + (next() > 0.5 ? Math.PI / 2 : 0);
    return {
      x: next(),
      y: next(),
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      long: 0.1 + next() * 0.3,
      wide: 0.01 + next() * 0.012,
      deep: 2 + next() * 3,
    };
  });
  // The nearest copy of a line, so the tile repeats.
  const near = (n: number) => n - Math.round(n);
  return (u, v) =>
    lines.reduce(
      (sum, l) => {
        const [x, y] = [near(u - l.x), near(v - l.y)];
        const across = (x * l.dy - y * l.dx) / l.wide;
        const along = (x * l.dx + y * l.dy) / l.long;
        if (Math.abs(across) > 3 || Math.abs(along) > 1) return sum;
        return sum + l.deep * Math.exp(-across * across) * (1 - along * along) ** 2;
      },
      slack(u, v) * 10,
    );
}

function weave(): Height {
  const threads = 72;
  const thick = tileNoise(threads, 23);
  return (u, v) => {
    const x = u * threads;
    const y = v * threads;
    const over = (Math.floor(x) + Math.floor(y)) % 2 === 0;
    const across = Math.sin(Math.PI * (x % 1));
    const down = Math.sin(Math.PI * (y % 1));
    const along = over ? across * (0.55 + 0.45 * down) : down * (0.55 + 0.45 * across);
    return along * (0.7 + 0.3 * thick(u, v));
  };
}

function heightTile(grain: Grain): Float32Array {
  const f = HEIGHTS[grain]();
  const out = new Float32Array(SIZE * SIZE);
  for (let y = 0, i = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) out[i++] = f(x / SIZE, y / SIZE);
  return out;
}

/** Turns heights into a normal map. `wrap` joins opposite edges for tiles. */
export function normalMap(
  heights: Float32Array,
  w: number,
  h: number,
  strength: number,
  wrap: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  const image = c.createImageData(w, h);
  const px = image.data;
  for (let y = 0, i = 0; y < h; y++) {
    const up = (y > 0 ? y - 1 : wrap ? h - 1 : 0) * w;
    const down = (y < h - 1 ? y + 1 : wrap ? 0 : y) * w;
    for (let x = 0; x < w; x++, i += 4) {
      const left = x > 0 ? x - 1 : wrap ? w - 1 : 0;
      const right = x < w - 1 ? x + 1 : wrap ? 0 : x;
      const dx = (heights[y * w + left]! - heights[y * w + right]!) * strength;
      const dy = (heights[down + x]! - heights[up + x]!) * strength;
      const k = 127.5 / Math.sqrt(dx * dx + dy * dy + 1);
      px[i] = 127.5 + dx * k;
      px[i + 1] = 127.5 + dy * k;
      px[i + 2] = 127.5 + k;
      px[i + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
  return canvas;
}

interface Strand {
  count: number;
  colours: string[];
  /** Length and thickness in pixels of the tile. */
  length: [number, number];
  width: [number, number];
  bend: number;
}
const FIBRES: Partial<Record<Grain, Strand[]>> = {
  fibre: [
    {
      count: 620,
      colours: ['rgba(74,44,18,.15)', 'rgba(255,232,196,.17)'],
      length: [14, 60],
      width: [0.5, 1],
      bend: 8,
    },
    { count: 46, colours: ['rgba(60,34,14,.36)'], length: [4, 14], width: [0.8, 1.6], bend: 4 },
  ],
  fleck: [
    {
      count: 260,
      colours: ['rgba(40,40,44,.38)', 'rgba(255,255,250,.45)', 'rgba(94,84,70,.4)'],
      length: [2, 12],
      width: [0.8, 2],
      bend: 3,
    },
    {
      count: 26,
      colours: ['rgba(40,76,130,.5)', 'rgba(160,52,40,.45)'],
      length: [3, 11],
      width: [1, 1.8],
      bend: 4,
    },
  ],
  fleckLight: [
    {
      count: 120,
      colours: ['rgba(90,84,74,.2)', 'rgba(150,140,120,.24)'],
      length: [2, 10],
      width: [0.7, 1.5],
      bend: 3,
    },
  ],
  cotton: [
    {
      count: 90,
      colours: ['rgba(150,130,100,.14)'],
      length: [10, 40],
      width: [0.6, 1.1],
      bend: 14,
    },
  ],
  mineral: [
    { count: 200, colours: ['rgba(90,90,90,.12)'], length: [0.5, 2], width: [0.8, 1.6], bend: 0 },
  ],
  husk: [
    {
      count: 260,
      colours: ['rgba(130,100,50,.2)', 'rgba(255,250,232,.4)'],
      length: [14, 60],
      width: [0.7, 1.6],
      bend: 6,
    },
  ],
  pulp: [
    {
      count: 260,
      colours: ['rgba(60,50,40,.16)', 'rgba(255,255,255,.2)'],
      length: [3, 14],
      width: [1, 2],
      bend: 6,
    },
  ],
};

function speckTile(grain: Grain): HTMLCanvasElement | null {
  const strands = FIBRES[grain];
  if (!strands && grain !== 'petals') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!;
  const next = random(hash(grain));
  const between = ([a, b]: [number, number]) => a + (b - a) * next();
  c.lineCap = 'round';
  /** Draws once for each edge it may cross, so the tile repeats. */
  const wrapped = (x: number, y: number, reach: number, draw: () => void) => {
    for (const ox of [0, x < reach ? SIZE : x > SIZE - reach ? -SIZE : 0])
      for (const oy of [0, y < reach ? SIZE : y > SIZE - reach ? -SIZE : 0]) {
        if ((ox === 0 && x < -SIZE) || (oy === 0 && y < -SIZE)) continue;
        c.setTransform(1, 0, 0, 1, x + ox, y + oy);
        draw();
      }
  };
  for (const s of strands ?? [])
    for (let i = 0; i < s.count; i++) {
      const long = between(s.length);
      const angle = next() * Math.PI;
      const [dx, dy] = [Math.cos(angle) * long, Math.sin(angle) * long];
      const bend = (next() - 0.5) * s.bend;
      c.strokeStyle = s.colours[Math.floor(next() * s.colours.length)]!;
      c.lineWidth = between(s.width);
      wrapped(next() * SIZE, next() * SIZE, long, () => {
        c.beginPath();
        c.moveTo(-dx / 2, -dy / 2);
        c.quadraticCurveTo(-dy * 0.035 * bend, dx * 0.035 * bend, dx / 2, dy / 2);
        c.stroke();
      });
    }
  if (grain === 'petals') petals(c, next, wrapped);
  return canvas;
}

/** Dried petals, stems and seeds pressed into the sheet. */
function petals(
  c: CanvasRenderingContext2D,
  next: () => number,
  wrapped: (x: number, y: number, reach: number, draw: () => void) => void,
) {
  const colours = ['#b8566a', '#d58f3f', '#7d6aa8', '#8a9a55', '#c9743f'];
  for (let i = 0; i < 26; i++) {
    const long = 9 + next() * 15;
    const turn = next() * Math.PI * 2;
    const colour = colours[Math.floor(next() * colours.length)]!;
    wrapped(next() * SIZE, next() * SIZE, 30, () => {
      c.rotate(turn);
      c.globalAlpha = 0.5;
      c.fillStyle = colour;
      c.beginPath();
      c.moveTo(-long / 2, 0);
      c.quadraticCurveTo(0, -long * 0.42, long / 2, 0);
      c.quadraticCurveTo(0, long * 0.3, -long / 2, 0);
      c.fill();
    });
  }
  for (let i = 0; i < 90; i++) {
    const turn = next() * Math.PI;
    const dark = next() > 0.4;
    wrapped(next() * SIZE, next() * SIZE, 6, () => {
      c.rotate(turn);
      c.globalAlpha = 0.75;
      c.fillStyle = dark ? '#5d4a30' : '#8f7a50';
      c.beginPath();
      c.ellipse(0, 0, 3.4, 1.7, 0, 0, 7);
      c.fill();
    });
  }
  c.globalAlpha = 1;
}

const tiles = new Map<Grain, GrainTile>();

/** Tiles are drawn once and shared: never change or dispose them. */
export function grainTile(kind: Grain): GrainTile {
  let tile = tiles.get(kind);
  if (!tile) {
    const heights = heightTile(kind);
    const specks = speckTile(kind);
    tile = {
      normal: repeating(normalMap(heights, SIZE, SIZE, 2.2, true)),
      heights,
      specks,
      flecked: specks && repeating(onWhite(specks), true),
    };
    tiles.set(kind, tile);
  }
  return tile;
}

function onWhite(specks: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, SIZE, SIZE);
  c.drawImage(specks, 0, 0);
  return canvas;
}

function repeating(canvas: HTMLCanvasElement, coloured = false): Texture {
  const t = new CanvasTexture(canvas);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.channel = 1;
  t.repeat.setScalar(0.1 / TILE_CM);
  t.anisotropy = 4;
  if (coloured) t.colorSpace = SRGBColorSpace;
  t.userData.shared = true;
  return t;
}
