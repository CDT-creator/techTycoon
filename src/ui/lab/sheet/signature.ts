import type { PhoneDesign } from '../../../design/types';
import { type Dot, lengthOf, type Stroke, widthOf } from './strokes';

/** What a finger drew, and the size of the paper it was drawn on. */
export interface Drawing {
  width: number;
  height: number;
  strokes: Stroke[];
}

/** Less ink than this, in pixels, is a slip of the finger and not a name. */
const LEAST = { length: 60, width: 34 };
export const isName = (strokes: Stroke[]) =>
  lengthOf(strokes) >= LEAST.length && widthOf(strokes) >= LEAST.width;

/** The most letters a signature may take in a save. */
const MOST = 1200;
/** One letter stands for a number from 0 to 82, so a point is two letters: the way from the last one. */
const FIRST = 40;
const BASE = 83;
const HALF = 41;
const letter = (n: number) => String.fromCharCode(FIRST + n);
const long = (n: number) => letter(Math.floor(n / BASE)) + letter(n % BASE);

/** A drawing as a short word that fits in a save. Fine detail goes first when there is too much of it. */
export function packInk({ width, height, strokes }: Drawing): string {
  for (let step = 5; ; step += 2) {
    const words = strokes.map((s) => packStroke(s, step));
    const text = [long(Math.round(width)) + long(Math.round(height)), ...words].join(' ');
    if (text.length <= MOST) return text;
  }
}

function packStroke(stroke: Stroke, step: number): string {
  const at = { x: Math.max(0, Math.round(stroke[0]!.x)), y: Math.max(0, Math.round(stroke[0]!.y)) };
  let word = long(at.x) + long(at.y);
  stroke.forEach((to, i) => {
    const far = Math.hypot(to.x - at.x, to.y - at.y);
    if (far < step && !(i === stroke.length - 1 && far >= 1)) return;
    // A quick hand leaves gaps wider than one letter can say.
    for (let hops = Math.ceil(far / HALF); hops > 0; hops--) {
      const [dx, dy] = [Math.round((to.x - at.x) / hops), Math.round((to.y - at.y) / hops)];
      word += letter(dx + HALF) + letter(dy + HALF);
      at.x += dx;
      at.y += dy;
    }
  });
  return word;
}

/** The drawing back from its word. Null when that is not one. */
export function unpackInk(text: string | undefined): Drawing | null {
  if (!text || text.length > MOST) return null;
  const words = text
    .split(' ')
    .map((word) => Array.from(word, (l) => l.charCodeAt(0) - FIRST))
    .filter((word) => word.length >= 4 && word.every((n) => n >= 0 && n < BASE));
  const [size, ...rest] = words.map(([a, b, c, d, ...more]) => ({
    x: a! * BASE + b!,
    y: c! * BASE + d!,
    more,
  }));
  if (!size?.x || !size.y || !rest.length) return null;
  const strokes = rest.map(({ x, y, more }) => {
    const stroke: Dot[] = [{ x, y }];
    for (let i = 0; i + 1 < more.length; i += 2) {
      const last = stroke.at(-1)!;
      stroke.push({ x: last.x + more[i]! - HALF, y: last.y + more[i + 1]! - HALF });
    }
    return stroke;
  });
  return { width: size.x, height: size.y, strokes };
}

/** A phone with the signature that was drawn on its sheet, if there is one. */
type Signed = PhoneDesign & { signature?: string };
export const drawingOn = (design: PhoneDesign) => unpackInk((design as Signed).signature);
/** Puts a drawing under a design. Null for a name that the game writes out. */
export const signWith = (design: PhoneDesign, drawing: Drawing | null): Signed => ({
  ...design,
  signature: drawing ? packInk(drawing) : undefined,
});
