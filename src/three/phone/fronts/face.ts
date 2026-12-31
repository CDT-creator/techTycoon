import { Color, SRGBColorSpace } from 'three';
import { frontLayout } from '../../../design/layout';
import { launchDay } from '../../../design/years';
import type { Hex, PhoneDesign } from '../../../design/types';
import { canvas, type Sheet } from '../papers/sheet';
import { type Tone, tonesOf } from '../papers/tones';

const FONT = '"Instrument Sans Variable", system-ui, sans-serif';
/** The time on every lock screen. The ribbon has come this far down by then. */
export const TIME = '10:24';

/** A lock screen in the making: the wallpaper is painted, and one of the looks goes over it. */
export interface Face extends Sheet {
  /** The unit all sizes are given in. */
  u: number;
  /** True when the wallpaper behind the clock is too light for white words. */
  bright: boolean;
  /** 0 to 1, how much the worst part of it gets in the way of the words. */
  unrest: number;
  /** Colour of words that shows on the wallpaper. */
  ink(alpha?: number): string;
  /** Shades of the ribbon: 0 is the dye itself, more is lighter and less is darker. */
  dye: Tone;
  /** Colour of words on the ribbon. */
  onDye: string;
  day: string;
  /** How far from the left the ribbon hangs, if there is a camera in that corner: it looks through it. */
  eyelet: number | null;
  /** Where the battery stands: clear of the round corner and of a camera on the right. */
  corner: { x: number; y: number };
}

/** A ribbon by its middle, its width and its lower end. */
export interface Hang {
  middle: number;
  wide: number;
  end: number;
}

/** One of the looks the system has had. */
export interface Front {
  /** Where its ribbon hangs, for whoever pulls it. */
  hangs(on: Pick<Face, 'c' | 'w' | 'h' | 'u' | 'eyelet'>): Hang;
  /** How far down its words and its ribbon reach over the wallpaper. */
  low(on: Pick<Face, 'c' | 'w' | 'h' | 'u'>): number;
  paint(face: Face): void;
}

/** Three dyes from the haberdasher. One of them stands out on any wallpaper. */
const VERMILION = '#e5482e';
const SAFFRON = '#f4b130';
const PETROL = '#1495a0';
export function dyeOn(wallpaper: Hex): Hex {
  const { h, s, l } = new Color(wallpaper).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
  const hue = h * 360;
  const grey = s * (1 - Math.abs(2 * l - 1)) < 0.08;
  if (grey || (hue > 50 && hue < 185)) return VERMILION;
  return hue >= 185 && hue < 300 ? SAFFRON : PETROL;
}

/** What the words of the clock have behind them: light or dark, and how uneven it is. */
function behind(c: CanvasRenderingContext2D, w: number, h: number) {
  const dots = canvas(5, 5);
  dots.imageSmoothingQuality = 'high';
  dots.drawImage(c.canvas, w * 0.15, h * 0.12, w * 0.85, h * 0.26, 0, 0, 5, 5);
  const { data } = dots.getImageData(0, 0, 5, 5);
  const lights = Array.from({ length: 25 }, (_, i) => {
    const [r = 0, g = 0, b = 0] = data.subarray(i * 4);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  });
  const bright = lights.reduce((sum, l) => sum + l, 0) / lights.length > 0.7;
  const worst = bright ? 0.95 - Math.min(...lights) : Math.max(...lights) - 0.25;
  return { bright, unrest: Math.min(1, Math.max(0, worst * 1.6)) };
}

/** What the glass leaves free for a look, in shares of the width: `x` from the left, `y` from the top. */
export interface Room {
  eyelet: number | null;
  corner: { x: number; y: number };
}

/** In steps of a hundredth, so pulling at the size of a phone seldom paints its screen anew. */
export function roomOn(design: PhoneDesign): Room {
  const { screen, cutout } = frontLayout(design);
  const kind = design.display.cutout;
  const share = (millimetres: number) => Math.round((millimetres / screen.width) * 100) / 100;
  const x = cutout ? share(cutout.x - screen.x + screen.width / 2) : 0;
  const y = cutout ? share(screen.y + screen.height / 2 - cutout.y) : 0;
  const inset = Math.max(0.045, share(screen.radius * 0.42));
  return {
    eyelet: kind === 'punchLeft' ? x : null,
    corner: {
      x: cutout && kind === 'punchRight' ? x - share(cutout.width / 2) - 0.03 : 1 - inset,
      y: Math.max(y, 0.054),
    },
  };
}

/** One hundredth of the width. Less where a screen is short, so everything still fits. */
export const unitOf = (w: number, h: number) => Math.min(w, h / 1.4) / 100;

export function faceOn(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  design: PhoneDesign,
): Face {
  const { wallpaperColour } = design.display;
  const tones = tonesOf(wallpaperColour);
  const ribbon = tonesOf(dyeOn(wallpaperColour));
  const { bright, unrest } = behind(c, w, h);
  const { eyelet, corner } = roomOn(design);
  return {
    c,
    w,
    h,
    ...tones,
    u: unitOf(w, h),
    bright,
    unrest,
    ink: (alpha = 1) =>
      bright ? tones.tone(0.24, 0.8, 0, alpha) : tones.tone(0.985, 0.16, 0, alpha),
    dye: (light, ...rest) => ribbon.tone(ribbon.light + light, ...rest),
    onDye: ribbon.light > 0.72 ? ribbon.tone(0.25, 0.7, -20) : ribbon.tone(0.985, 0.2),
    day: launchDay(design.year),
    eyelet: eyelet && eyelet * w,
    corner: { x: corner.x * w, y: corner.y * w },
  };
}

interface Words {
  weight?: number;
  colour?: string;
  align?: CanvasTextAlign;
  narrow?: boolean;
}
export function font(size: number, weight: number, narrow = false) {
  return `${weight} ${narrow ? 'condensed ' : ''}${size}px ${FONT}`;
}
export function say(
  { c, ink }: Face,
  words: string,
  x: number,
  y: number,
  size: number,
  { weight = 500, colour = ink(), align = 'left', narrow }: Words = {},
) {
  c.font = font(size, weight, narrow);
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = colour;
  c.fillText(words, x, y);
}

/** Outline of a ribbon that hangs from the top edge, with a notch cut into its end. */
export function ribbon(
  { c }: Pick<Face, 'c'>,
  x: number,
  wide: number,
  end: number,
  notch = wide * 0.38,
) {
  const top = -wide;
  c.beginPath();
  c.moveTo(x - wide / 2, top);
  c.lineTo(x + wide / 2, top);
  c.lineTo(x + wide / 2, end);
  c.lineTo(x, end - notch);
  c.lineTo(x - wide / 2, end);
  c.closePath();
}

/** Signal and battery in the upper right corner, and the network where there is room for its name. */
export function status(
  { c, corner: { x, y } }: Pick<Face, 'c' | 'corner'>,
  size: number,
  colour: string,
  network = false,
) {
  c.fillStyle = colour;
  // The battery stands upright, like the thing itself.
  const [wide, rim] = [size * 0.56, Math.max(1, size * 0.12)];
  const [left, top] = [x - wide, y - size / 2];
  c.globalAlpha *= 0.42;
  c.beginPath();
  c.roundRect(left, top, wide, size, rim);
  c.fill();
  c.globalAlpha /= 0.42;
  c.beginPath();
  c.roundRect(left, top + size * 0.22, wide, size * 0.78, rim);
  c.rect(left + wide * 0.27, top - rim, wide * 0.46, rim);
  for (let i = 0; i < 4; i++) {
    const tall = size * (0.28 + 0.24 * i);
    c.rect(left - size * (0.62 + 0.3 * (3 - i)), top + size - tall, size * 0.19, tall);
  }
  c.fill();
  if (!network) return;
  c.font = font(size * 0.98, 600);
  c.textAlign = 'right';
  c.textBaseline = 'middle';
  c.fillText('Northline', left - size * 1.95, y + size * 0.05);
}

/**
 * Calms the wallpaper behind the clock, so the words read on any picture. It deepens the
 * colours that are there, as a filter would; a layer of grey would make them look dusty.
 */
export function veil({ c, w, tone, bright, unrest }: Face, low: number, strength = 1) {
  const filter = (alpha: number) => (bright ? tone(0.6, 0.6, 0, alpha) : tone(0.6, 1.1, -6, alpha));
  const g = c.createLinearGradient(0, 0, 0, low);
  g.addColorStop(0, filter(unrest * strength));
  g.addColorStop(0.7, filter(unrest * strength));
  g.addColorStop(1, filter(0));
  c.globalCompositeOperation = bright ? 'screen' : 'multiply';
  c.fillStyle = g;
  c.fillRect(0, 0, w, low);
  c.globalCompositeOperation = 'source-over';
}

/** A small arrow near the end of the ribbon, for whoever has not pulled it yet. */
export function tug({ c, onDye }: Face, x: number, y: number, size: number) {
  c.strokeStyle = onDye;
  c.lineWidth = size * 0.3;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - size, y - size * 0.6);
  c.lineTo(x, y);
  c.lineTo(x + size, y - size * 0.6);
  c.stroke();
}

/** Runs some drawing with a shadow under it. */
export function lifted({ c }: Face, blur: number, down: number, alpha: number, draw: () => void) {
  c.save();
  c.shadowColor = `rgba(0,0,0,${alpha})`;
  c.shadowBlur = blur;
  c.shadowOffsetY = down;
  draw();
  c.restore();
}
