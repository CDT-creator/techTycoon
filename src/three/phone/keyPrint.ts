import {
  type BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  MeshBasicMaterial,
  SRGBColorSpace,
} from 'three';
import type { FrontKey } from '../../design/layout';
import { FONT } from '../logo';
import { box, loft, paintAgainWithFont } from './camera';

/** What is printed on the keys of the front: letters, arrows and handsets, all on one sheet. */

/** How far a key stands out of the front, in mm. */
export const KEY_RAISE = 0.55;
/** Letters stand a little higher, so that a thumb finds the edge of each. */
export const LETTER_RAISE = 0.7;

const SIGNS = [
  'touchBack',
  'touchHome',
  'touchMenu',
  'call',
  'end',
  'menu',
  'back',
  'arrows',
] as const;
type Sign = (typeof SIGNS)[number];
/** Keys of a keyboard that are drawn, because not every typeface has them. */
const DRAWN = ['⌫', '⇧', '↵'];
/** Everything that can stand on a key, one in each cell of the sheet. */
const GLYPHS: readonly string[] = [...SIGNS, ...'QWERTYUIOPASDFGHJKLZXCVBNM.', ...DRAWN];
const CELL = 96;
const ACROSS = 8;
const DOWN = Math.ceil(GLYPHS.length / ACROSS);

type Pen = CanvasRenderingContext2D;
function line(c: Pen, ...points: [number, number][]) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

/** A handset: a bent grip with an earpiece and a mouthpiece hanging from it. */
function handset(c: Pen, turn: number) {
  c.save();
  c.translate(48, 48);
  c.rotate(turn);
  c.translate(-48, -48);
  c.lineWidth = 11;
  c.beginPath();
  c.arc(48, 78, 38, Math.PI * 1.22, Math.PI * 1.78);
  c.stroke();
  for (const x of [14, 62]) {
    c.beginPath();
    c.roundRect(x, 46, 20, 18, 6);
    c.fill();
  }
  c.restore();
}

/** Simple line symbols, 96 across. */
const drawings: Record<Sign, (c: Pen) => void> = {
  touchBack: (c) => line(c, [58, 24], [32, 48], [58, 72]),
  touchHome: (c) => {
    line(c, [24, 48], [48, 26], [72, 48]);
    line(c, [32, 44], [32, 72], [64, 72], [64, 44]);
  },
  touchMenu: (c) => [32, 48, 64].forEach((y) => line(c, [26, y], [70, y])),
  menu: (c) => [30, 48, 66].forEach((x) => c.fillRect(x - 5, 43, 10, 10)),
  back: (c) => {
    line(c, [64, 64], [64, 42], [34, 42]);
    line(c, [46, 28], [32, 42], [46, 56]);
  },
  call: (c) => handset(c, -Math.PI / 4),
  end: (c) => handset(c, Math.PI),
  // One for each way, out on the ring. The middle stays free for the key that says yes.
  arrows: (c) => {
    c.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      line(c, [42, 14.5], [48, 9], [54, 14.5]);
      c.translate(48, 48);
      c.rotate(Math.PI / 2);
      c.translate(-48, -48);
    }
  },
};
const symbols: Record<string, (c: Pen) => void> = {
  '⌫': (c) => {
    line(c, [38, 30], [74, 30], [74, 66], [38, 66], [20, 48], [38, 30]);
    line(c, [48, 41], [62, 55]);
    line(c, [62, 41], [48, 55]);
  },
  '⇧': (c) =>
    line(c, [48, 22], [74, 50], [60, 50], [60, 72], [36, 72], [36, 50], [22, 50], [48, 22]),
  '↵': (c) => {
    line(c, [72, 28], [72, 54], [28, 54]);
    line(c, [42, 40], [28, 54], [42, 68]);
  },
};

function printSheet(c: Pen, dark: boolean) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  const plain = dark ? '#3a3b40' : '#d9dade';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `600 62px ${FONT}`;
  GLYPHS.forEach((glyph, i) => {
    c.save();
    c.translate((i % ACROSS) * CELL, Math.floor(i / ACROSS) * CELL);
    c.strokeStyle = c.fillStyle =
      glyph === 'call' ? '#3fbf5f' : glyph === 'end' ? '#e8483f' : plain;
    c.lineWidth = 7;
    const draw = drawings[glyph as Sign] ?? symbols[glyph];
    if (draw) draw(c);
    else c.fillText(glyph, 48, 51);
    c.restore();
  });
}

const materials = new Map<boolean, MeshBasicMaterial>();
/** Dark print for pale keys, and pale print for dark ones. */
export function glyphMaterial(dark: boolean): MeshBasicMaterial {
  let m = materials.get(dark);
  if (m) return m;
  const canvas = document.createElement('canvas');
  canvas.width = CELL * ACROSS;
  canvas.height = CELL * DOWN;
  const c = canvas.getContext('2d')!;
  const print = () => printSheet(c, dark);
  print();
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  paintAgainWithFont(map, print);
  m = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  m.userData.shared = true;
  materials.set(dark, m);
  return m;
}

/** What is printed on a key: a flat square with its cell of the sheet, or nothing. */
export function glyphOn(k: FrontKey, z: number): BufferGeometry[] {
  const cell = GLYPHS.indexOf(k.kind === 'letter' ? (k.cap ?? '') : k.kind);
  if (cell < 0) return [];
  const least = Math.min(k.height, k.width);
  const [size, raise] = k.kind.startsWith('touch')
    ? [k.height * 1.4, 0.02]
    : k.kind === 'arrows'
      ? [k.width, 0.62]
      : k.kind === 'letter'
        ? [least * 0.92, LETTER_RAISE + 0.03]
        : [least * 1.02, KEY_RAISE + 0.03];
  const g = loft(
    box(size, size, 0.01, 1),
    [
      { inset: 0, z: 0 },
      { inset: 0.001, z: 0 },
    ],
    { cap: true },
  );
  const at = g.getAttribute('position');
  const [column, row] = [cell % ACROSS, Math.floor(cell / ACROSS)];
  const uv: number[] = [];
  for (let i = 0; i < at.count; i++)
    uv.push(
      (column + at.getX(i) / size + 0.5) / ACROSS,
      1 - (row + 0.5 - at.getY(i) / size) / DOWN,
    );
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return [g.translate(k.x, k.y, z + raise)];
}
