import type { PhoneDesign } from '../../design/types';
import { canvas, paintWallpaper, type Sheet, tonesOf } from './screenPapers';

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

/** The lock screen, in the fashion of its year. */
export function paintFace(design: PhoneDesign, w: number, h: number): CanvasRenderingContext2D {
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
