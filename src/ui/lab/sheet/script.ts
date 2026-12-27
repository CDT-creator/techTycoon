import { smooth, type Stroke } from './strokes';

/**
 * A handwriting made for signing. Each letter is a few points for the pen to pass
 * through, 10 high for a small letter and 22 for a capital, with y pointing up.
 * Small letters are joined up; the marks after a bar are added when the word is done.
 */
// prettier-ignore
const SMALL: Record<string, [width: number, points: string]> = {
  a: [11, '7.5 9.6 4 9.6 1.4 5 3.6 .6 7 3.6 9 9.4 8.8 3 10.4 .3'],
  b: [10, '4.5 14 5 21 3.2 20 2.6 8 3 1 6 .3 8.4 4 7 8.4 8 7.6 10 8'],
  c: [9, '6.8 8.6 4.6 9.8 1.6 6 2.6 1 5.8 .4 8.6 2.6'],
  d: [11.6, '7.5 9.4 4 9.6 1.4 5 3.6 .6 7 3.6 10 13 11.2 21.5 9.6 12 9 3 10.6 .3'],
  e: [8.6, '3 3 6.6 6.6 5.4 9.8 2.2 7 2 2 5 .2 8.2 2.6'],
  f: [7.6, '4 12 6.6 20 4.8 21.4 3.4 12 2.6 -4 1.6 -9 3.6 -7.4 3.6 -.6 7 2'],
  g: [10.6, '7.4 9.4 4 9.6 1.4 5.4 3.4 1.4 6.8 4 8.8 9.4 7.6 -2 4.6 -9.6 2 -7.6 5.4 -2.4 10 2'],
  h: [10.4, '4.4 14 5.2 21 3.4 20 2.6 8 2.2 .4 3.6 6.4 6.6 9.6 8 7 7.8 2 9.4 .3'],
  i: [5.4, '3 9.4 2.8 3 4.4 .3|4.2 14 4.6 14.4'],
  j: [6, '3.6 9.4 2.6 -3 .4 -9.4 -1.8 -7.4 1.6 -2.4 5.6 2|4.4 14 4.8 14.4'],
  k: [10.4, '4.4 14 5.2 21 3.4 20 2.6 8 2.2 .4 3.6 5.4 7 9.4 6.6 6.2 3.6 5 6.6 1.6 9.4 .3'],
  l: [6.4, '4 12 5.6 20.6 3.6 20 2.6 8 3.2 .8 5.4 .4'],
  m: [15.4, '2.4 9.4 2.2 .6 4 7 6.8 9.6 7.4 6 7 .6 8.8 7 11.8 9.6 12.8 6 12.4 1.6 14.2 .3'],
  n: [10.8, '2.4 9.4 2.2 .6 4 7 7 9.6 8 6 7.8 1.6 9.6 .3'],
  o: [9.8, '6 9.4 3 9 1.4 4.6 3.8 .4 7 2.8 7 8 5.4 9.2 9.4 8.2'],
  p: [10, '2.8 9.6 1.8 -2 1.2 -9.6 2.4 0 4.4 8 7.2 9.2 7.6 4 5 .4 3 2 9.4 1'],
  q: [10.8, '7.4 9.4 4 9.6 1.4 5 3.6 1.2 7 4 8.8 9.4 7.6 -3 7.4 -9.6 9 -4 10.4 1.6'],
  r: [8.4, '2.6 10.4 3.4 8.8 6.4 8.8 5.6 3 7 .3'],
  s: [7.8, '4 9.8 5.8 5.4 4.6 .8 1.4 1 4 .6 7.4 2'],
  t: [6.8, '3.6 10 5 16.6 3.6 9 3 2 5 .3|-.6 10.6 8.6 12'],
  u: [11, '2.6 9.4 2.4 3 4.4 .4 7.4 4 8.8 9.4 8.6 3 10.4 .3'],
  v: [9.8, '2.6 9.4 3.8 .6 6 3 7.4 9 9.6 8.4'],
  w: [13.8, '2.6 9.4 3.2 1 5.6 1.4 7 8.4 7.8 1.2 10.2 2 11.4 9 13.6 8.4'],
  x: [9.4, '2.4 9 4.4 7 5.6 2 8.6 .4|7.6 9.6 1.6 0'],
  y: [10.8, '2.6 9.4 2.6 4 4.8 1.6 7.4 5 8.6 9.4 7.2 -2.4 4.4 -9.6 1.8 -7.6 5 -2.4 10.4 2'],
  z: [10, '2 9 6.8 9 2 1 5.6 .6 5.4 -5 3 -9 2 -6.6 5.4 -2 9.6 2'],
};
/** In a capital the strokes come one after the other, and the last one leads on to the next letter. */
// prettier-ignore
const CAPITALS: Record<string, [width: number, points: string]> = {
  A: [16, '4.4 8 9 7.2 15 9|0 0 4 4 10 16 12.6 22 13 10 13.4 1 15.6 .4'],
  B: [14, '3.4 20 2.4 8 1.6 .4|0 17 5 22 11 20.4 10 14 4.6 11.6 11.6 10 11.4 2.6 5 -.4 .6 2'],
  C: [14, '12.6 18 11.6 21.8 6 19.6 1.4 10 4 1.2 9.6 .6 14 3.6'],
  D: [17, '4 20.4 3 8 2 1|0 18.6 6 22 14 17 14.6 7 8 .2 .6 1.2'],
  E: [12, '12 19 9.6 22 4.4 19.6 4.6 13.4 8 12 3 10.6 1.6 4.4 5 .2 11.6 2.6'],
  F: [11, '7 20 6.4 8 3 .2 0 2|.6 18 5 21.6 14 21|3 11 10.4 11.8'],
  G: [15, '13 18 10.6 21.8 4.4 18 1.4 9 5 1 10.4 4 12.2 11 11.4 2 8 -7 3.6 -6 8 0 15 2'],
  H: [14.6, '2 20 3.4 21.6 3 10 1.6 .2|2.4 10.4 7 12.4 12 11|13 22 11.4 10 11.4 1 14 .6'],
  I: [9, '1 14 6 21.6 7 20 4.6 6 1.6 .4 -1.6 3 3 4.6 9 2'],
  J: [11, '1 15 7 21.8 8 19 6 2 3 -8 -1 -6.6 3.6 -1 11 2'],
  K: [15, '2.6 20 3.6 21.4 3 10 1.6 .2|13 21.4 7 14 3.6 10.6 7 9.6 11 2 15 .6'],
  L: [14, '2 16 7 22 8 18.6 4.6 8 2 1.2 0 1 3 3 8 0 14 2'],
  M: [18, '0 .4 2.6 8 4.4 21 6.4 12 8 4 11 14 14 21.6 14.4 10 15 1 17.4 .6'],
  N: [18, '0 .4 2.4 8 4 21 7.4 11 11 .8 12.6 10 14.6 22 17.6 21'],
  O: [16, '8.6 21.4 3.4 18 1.2 8.6 5.6 .6 12 4 14 14 9.4 21.4 5.6 18 9 15.4 16 17'],
  P: [12, '4 19.6 3 8 1.6 -.4|0 16.6 5 22 12.4 19.6 11.8 12.4 5 10.4 3.4 11.6'],
  Q: [16.4, '8.6 21.4 3.4 18 1.2 8.6 5.6 .6 12 4 14 14 9.4 21.4 4.4 19|7 5.6 10.6 3 16.4 -2.4'],
  R: [15.6, '4 19.6 3 8 1.6 0|0 16.6 5 22 12.4 19.6 11.4 13 5 10.8 9 8 12 1.6 15.6 .6'],
  S: [14, '12 18 10.4 21.8 5 19.6 5.4 14 10.4 8 8.4 1.2 2 .4 .4 4.4 6 3.4 14 2'],
  T: [10, '0 17.6 4 21.6 10 19.8 17 22|8 20.6 7 8 4 .4 .6 2.2'],
  U: [16, '1 18 3.4 21.4 3.2 8 6.4 .6 11 7 13 21.4 12.6 8 13.4 1 16 .6'],
  V: [15, '.6 18 3 21.6 5 8 6.6 .4 10.4 11 14 21.4 17 21'],
  W: [20, '.6 18 3 21.6 4.4 8 6 .6 9 9 10.6 16 11.6 6 13 .8 16.6 12 19 21.6 21.4 21'],
  X: [14, '13.4 21.4 7 10 .6 .2|1 19 3.6 21.4 7 11 11 .8 14.6 1.6'],
  Y: [13.6, '.6 18 3 21.4 4.6 11.6 8 11 12.4 21.6 10 4 6 -8 1.6 -6.6 6 -.4 13.6 2.4'],
  Z: [13.6, '1 18 4 21.6 12.4 20.6 6 10 .6 1 6 1.6 13.6 1.6'],
};
/** Letters from other alphabets get the wave that most signatures end in anyway. */
const WAVE: [number, string] = [9, '3 8 4 2 7 7 9 1'];

const SMALL_SIZE = 0.82;
/** Capitals whose last stroke ends too far away to lead into the next letter. */
const APART = new Set('BDFNOPTVW');
const LEAN = 0.32;
/** The line climbs a little. Hopeful, but not reckless. */
const CLIMB = 0.075;
const WORD = 7;

const strokesIn = (text: string): Stroke[] =>
  text.split('|').map((part) => {
    const n = part.split(' ').map(Number);
    return Array.from({ length: n.length / 2 }, (_, i) => ({ x: n[i * 2]!, y: n[i * 2 + 1]! }));
  });

/** A hand gets lazier along a word: later letters are lower and closer. */
const tired = (i: number) => Math.max(0.5, 1 - Math.max(0, i - 2) * 0.09);

function writeWord(word: string, from: number): { strokes: Stroke[]; end: number } {
  const strokes: Stroke[] = [];
  const marks: Stroke[] = [];
  let line: Stroke = [];
  let x = from;
  [...word].forEach((letter, i) => {
    const capital = CAPITALS[letter];
    const [width, points] = capital ?? SMALL[letter] ?? WAVE;
    const tall = capital ? 1 : SMALL_SIZE * tired(i);
    const wide = capital ? 1 : SMALL_SIZE * (0.4 + 0.6 * tired(i));
    const parts = strokesIn(points).map((s) =>
      s.map((p) => ({ x: x + p.x * wide, y: p.y * tall })),
    );
    if (capital) {
      if (line.length) strokes.push(line);
      strokes.push(...parts.slice(0, -1));
      line = parts.at(-1)!;
      if (APART.has(letter)) {
        strokes.push(line);
        line = [];
      }
    } else {
      line = [...line, ...parts[0]!];
      marks.push(...parts.slice(1));
    }
    x += width * wide;
  });
  if (line.length) strokes.push(line);
  return { strokes: [...strokes, ...marks], end: x };
}

/** The stroke under a name that says the matter is settled. */
const flourish = (width: number): Stroke =>
  (
    [
      [width * 1.02, 0],
      [width * 1.12, 5],
      [width * 1.1, -5],
      [width * 0.6, -9],
      [width * 0.12, -7],
      [width * 0.1, -10],
      [width * 0.5, -12.4],
      [width * 0.96, -10],
    ] as const
  ).map(([x, y]) => ({ x, y }));

/** A name as a signature: strokes in the order the pen makes them, with y pointing down. */
export function signatureOf(name: string): Stroke[] {
  const plain = name.normalize('NFD').replace(/\p{M}/gu, '').trim() || 'X';
  const words = plain
    .split(/[\s-]+/)
    .map((w) => w.replace(/[^\p{L}]/gu, ''))
    .filter(Boolean)
    .slice(0, 3)
    .map((w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase());
  let x = 0;
  const strokes = (words.length ? words : ['X']).flatMap((word) => {
    const { strokes: made, end } = writeWord(word, x);
    x = end + WORD;
    return made;
  });
  return [...strokes, flourish(x - WORD)].map((stroke) =>
    smooth(stroke, 0.8).map((p) => ({ x: p.x + p.y * LEAN, y: -p.y - p.x * CLIMB })),
  );
}
