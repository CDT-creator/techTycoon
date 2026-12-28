import type { BoxArt, BoxPattern, Company } from '../../design/types';
import { drawLogo } from '../logo';
import { patterns } from './patterns';
import type { Sheet, TextStyle } from './sheet';

export interface Picture {
  image: CanvasImageSource;
  /** Width divided by height. */
  aspect: number;
}
export interface Artwork {
  art: BoxArt;
  pattern: BoxPattern;
  name: string;
  company: Company;
  front: Picture | null;
  back: Picture | null;
  /** Up to three lines that stand above everything else. */
  claims?: string[];
  /** How much further down they begin, in centimetres, where a seal lies over the upper edge. */
  claimsFrom?: number;
  /** The part of the sheet that shows from the front, in centimetres. Patterns go past it. */
  frame: Area;
}
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One pass of the printing press. The same artwork is drawn once in ink and once as a mask. */
export interface Pass {
  ink: string;
  /** For patterns that sit behind something else. */
  soft: string;
  /** Pictures are printed as they are, or as a flat shape in this colour. */
  shape: string | null;
  /** Colour to clear round words and logos when the pattern behind them is loud. */
  clear: string | null;
}

export function drawFace(s: Sheet, art: Artwork, pass: Pass) {
  const loud = art.art === 'pattern';
  // Choosing the pattern as the picture always shows one.
  const pattern = loud && art.pattern === 'none' ? 'waves' : art.pattern;
  const { x, y, w, h } = art.frame;
  const strip = claimStrip(s, art, w);
  s.c.save();
  if (strip) {
    // Nobody reads small words on a pattern, so it stops where they stand.
    s.c.beginPath();
    s.c.rect(0, 0, s.w, s.h);
    s.c.rect(0, 0, s.w, y + strip.height);
    s.c.clip('evenodd');
  }
  s.c.fillStyle = s.c.strokeStyle = loud ? pass.ink : pass.soft;
  patterns[pattern](s.c, s.w, s.h);
  s.c.restore();
  s.c.save();
  s.c.translate(x, y);
  strip?.print(pass.ink);
  const top = strip?.height ?? 0;
  s.c.translate(0, top);
  layouts[art.art](s, art, pass, w, h - top);
  s.c.restore();
}

/** What the box promises: one line under another across the top, with a rule below. Null for a quiet box. */
function claimStrip(s: Sheet, { claims = [], claimsFrom = 0 }: Artwork, w: number) {
  if (!claims.length) return null;
  const margin = Math.min(w * 0.085, 0.9);
  const wide = w - margin * 2;
  const wanted: TextStyle = { size: 0.62, weight: 650, spacing: -0.02 };
  // All of them as large as the longest allows, so that none seems to matter less.
  const size = Math.min(...claims.map((line) => s.fitted(line, wide, wanted).size));
  const step = size * 1.42;
  const top = margin + claimsFrom;
  const end = top + claims.length * step + size * 0.1;
  return {
    height: end + 0.1,
    print(ink: string) {
      claims.forEach((line, i) =>
        s.text(line, margin, top + size * 0.8 + i * step, { ...wanted, size, colour: ink }),
      );
      s.c.fillStyle = ink;
      s.c.fillRect(margin, end, wide, 0.045);
    },
  };
}

type Layout = (s: Sheet, art: Artwork, pass: Pass, w: number, h: number) => void;

const layouts: Record<BoxArt, Layout> = {
  blank: () => undefined,
  pattern: () => undefined,

  device: (s, art, pass, w, h) => {
    const tall = Math.min(h * 0.72, (w * 0.7) / (art.front?.aspect ?? 0.5));
    if (art.front) picture(s, art.front, w / 2, h * 0.445, tall, pass);
    caption(s, art, pass, w, h);
  },

  pair: (s, art, pass, w, h) => {
    const tall = Math.min(h * 0.62, (w * 0.56) / (art.front?.aspect ?? 0.5));
    const step = w * 0.15;
    if (art.back) picture(s, art.back, w / 2 + step, h * 0.4, tall, pass);
    if (art.front) picture(s, art.front, w / 2 - step, h * 0.49, tall, pass);
    caption(s, art, pass, w, h);
  },

  logo: (s, art, pass, w, h) => {
    const size = Math.min(w * 0.52, h * 0.5);
    if (pass.clear && art.pattern !== 'none') {
      s.c.fillStyle = pass.clear;
      s.c.beginPath();
      s.c.arc(w / 2, h * 0.46, size * 0.76, 0, Math.PI * 2);
      s.c.fill();
    }
    logo(s, art.company, pass.ink, w / 2 - size / 2, h * 0.46 - size / 2, size);
  },

  wordmark: (s, art, pass, w, h) => {
    const margin = w * 0.09;
    // Long names read better up the box than squeezed across it.
    const across = s.fitted(art.name, w - margin * 2, { size: 3, weight: 700, spacing: -0.045 });
    const along = s.fitted(art.name, h - margin * 2.2, {
      size: w * 0.52,
      weight: 700,
      spacing: -0.045,
    });
    const print = (x: number, y: number, style: TextStyle) => {
      if (pass.clear && art.pattern !== 'none') s.outline(art.name, x, y, style, 0.42, pass.clear);
      s.text(art.name, x, y, { ...style, colour: pass.ink });
    };
    if (art.name.length > 3 && along.size > across.size * 1.5) {
      s.c.save();
      s.c.translate(w / 2 + along.size * 0.34, h - margin);
      s.c.rotate(-Math.PI / 2);
      print(0, 0, along);
      s.c.restore();
    } else print(w / 2, h * 0.46 + across.size * 0.35, { ...across, align: 'center' });
  },
};

function caption(s: Sheet, art: Artwork, pass: Pass, w: number, h: number) {
  const margin = Math.min(w * 0.085, 0.9);
  const base = h - margin;
  const mark = 0.72;
  logo(s, art.company, pass.ink, w - margin - mark, base - mark * 0.86, mark);
  const style = s.fitted(art.name, w - margin * 3 - mark, { size: 0.8, spacing: -0.03 });
  if (pass.clear && art.pattern !== 'none')
    s.outline(art.name, margin, base, style, 0.3, pass.clear);
  s.text(art.name, margin, base, { ...style, colour: pass.ink });
}

export function logo(
  s: Sheet,
  company: Company,
  colour: string,
  x: number,
  y: number,
  size: number,
) {
  s.c.save();
  s.c.translate(x, y);
  drawLogo(s.c, company, size, colour);
  s.c.restore();
}

function picture(s: Sheet, p: Picture, x: number, y: number, tall: number, pass: Pass) {
  const wide = tall * p.aspect;
  const at = [x - wide / 2, y - tall / 2, wide, tall] as const;
  if (pass.shape) s.c.drawImage(silhouette(p, pass.shape, tall * s.scale), ...at);
  else {
    s.c.save();
    // Canvas shadows are measured in pixels, whatever the scale.
    s.c.shadowColor = 'rgba(0,0,0,.34)';
    s.c.shadowBlur = 0.5 * s.scale;
    s.c.shadowOffsetY = 0.22 * s.scale;
    s.c.drawImage(p.image, ...at);
    s.c.restore();
  }
}

/** The picture's outline filled with one colour. */
function silhouette(p: Picture, colour: string, tall: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.height = Math.round(tall);
  canvas.width = Math.round(tall * p.aspect);
  const c = canvas.getContext('2d')!;
  c.drawImage(p.image, 0, 0, canvas.width, canvas.height);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = colour;
  c.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}
