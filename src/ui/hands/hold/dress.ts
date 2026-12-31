import type { Look } from '../../../design/selwick';
import type { PhoneDesign } from '../../../design/types';
import { dyeOn, font } from '../../../three/phone/fronts/face';
import { tonesOf, type Tone } from '../../../three/phone/papers/tones';

/**
 * How Selwick dresses its apps in each of its looks. The lock screens (`three/phone/fronts`) come from the
 * same drawer: cloth and paper first, then satin, flat tape, a thin margin, slips of paper, and silk.
 */
export type Pen = CanvasRenderingContext2D;
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Style = Look['id'];

export interface Dress {
  id: Style;
  /** The colour of the phone's own ribbon, in shades: 0 is the dye itself. */
  dye: Tone;
  /** Shades of the wallpaper's colour. */
  tone: Tone;
  /** Words on a page, quieter ones, words on the dye, and lines. */
  ink: string;
  soft: string;
  onDye: string;
  line: string;
  /** Corners of cards and buttons, in units. */
  round: number;
  /** The weight of a title and of a button. */
  bold: number;
  narrow: boolean;
  dark: boolean;
}

const PLAIN: Record<Style, Pick<Dress, 'round' | 'bold' | 'narrow' | 'dark'>> = {
  cloth: { round: 0, bold: 700, narrow: false, dark: false },
  satin: { round: 2.4, bold: 700, narrow: false, dark: false },
  tape: { round: 0, bold: 700, narrow: true, dark: false },
  margin: { round: 20, bold: 500, narrow: false, dark: false },
  slips: { round: 3, bold: 650, narrow: false, dark: false },
  loom: { round: 6, bold: 600, narrow: false, dark: true },
};

export function dressOf(id: Style, design: PhoneDesign): Dress {
  const { wallpaperColour } = design.display;
  const own = tonesOf(wallpaperColour);
  const ribbon = tonesOf(dyeOn(wallpaperColour));
  const { dark } = PLAIN[id];
  const paper = id === 'cloth' || id === 'satin';
  return {
    id,
    ...PLAIN[id],
    tone: own.tone,
    dye: (light, ...rest) => ribbon.tone(ribbon.light + light, ...rest),
    onDye: ribbon.light > 0.72 ? ribbon.tone(0.25, 0.7, -20) : ribbon.tone(0.985, 0.2),
    ink: dark ? '#f6f3f0' : paper ? '#33271c' : own.tone(0.24, 0.5),
    soft: dark ? 'rgba(246,243,240,0.66)' : paper ? 'rgba(51,39,28,0.7)' : own.tone(0.46, 0.35),
    line: dark ? 'rgba(255,255,255,0.16)' : paper ? 'rgba(80,58,36,0.32)' : own.tone(0.84, 0.3),
  };
}

export interface Words {
  weight?: number;
  colour?: string;
  align?: CanvasTextAlign;
  narrow?: boolean;
  /** Never wider than this: longer words get smaller. */
  most?: number;
}
/** Writes one line. `y` is the line it stands on. */
export function write(c: Pen, words: string, x: number, y: number, size: number, w: Words = {}) {
  const { weight = 500, align = 'left', narrow = false, most } = w;
  c.font = font(size, weight, narrow);
  if (most) {
    const wide = c.measureText(words).width;
    if (wide > most) c.font = font((size * most) / wide, weight, narrow);
  }
  if (w.colour) c.fillStyle = w.colour;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillText(words, x, y);
}

/** Breaks a sentence into lines that fit, in the letters that `write` would use. */
export function rowsOf(c: Pen, words: string, wide: number, size: number, weight = 500): string[] {
  c.font = font(size, weight);
  const rows: string[] = [];
  for (const word of words.split(' ')) {
    const longer = rows.length ? `${rows.at(-1)!} ${word}` : word;
    if (rows.length && c.measureText(longer).width <= wide) rows[rows.length - 1] = longer;
    else rows.push(word);
  }
  return rows;
}

export function outlineOf(c: Pen, { x, y, w, h }: Rect, round: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.max(0, Math.min(round, w / 2, h / 2)));
}

/** Runs some drawing with a soft shadow under it. */
export function raised(c: Pen, blur: number, down: number, alpha: number, draw: () => void) {
  c.save();
  c.shadowColor = `rgba(0,0,0,${alpha})`;
  c.shadowBlur = blur;
  c.shadowOffsetY = down;
  draw();
  c.restore();
}

/** Stitches along a line, as seams on cloth and as Selwick's sign that something is being done. */
export function stitches(
  c: Pen,
  from: [number, number],
  to: [number, number],
  size: number,
  colour: string,
) {
  c.save();
  c.strokeStyle = colour;
  c.lineWidth = Math.max(1, size * 0.4);
  c.setLineDash([size * 1.5, size]);
  c.beginPath();
  c.moveTo(...from);
  c.lineTo(...to);
  c.stroke();
  c.restore();
}
