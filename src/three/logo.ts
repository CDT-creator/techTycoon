import { catalog } from '../design/catalog';
import type { Company } from '../design/types';

/** The game's typeface, for lettering drawn on products. */
export const FONT = '"Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif';

/** One or two letters from a company name: "Harbour Light" gives "HL". */
export function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1 ? words.slice(0, 2).map(firstLetter).join('') : firstLetter(name.trim());
  return letters.toUpperCase() || 'T';
}

const firstLetter = (word: string) => [...word][0] ?? '';

/** Fills the company's mark into a square of `size`, with its top left corner at 0, 0. */
export function drawLogo(
  c: CanvasRenderingContext2D,
  company: Company,
  size: number,
  colour: string,
) {
  const logo = catalog.logos.find((l) => l.id === company.logo);
  c.save();
  c.fillStyle = colour;
  c.scale(size / 100, size / 100);
  if (logo) c.fill(new Path2D(logo.path));
  else drawLetters(c, monogram(company.name));
  c.restore();
}

/** Letters scaled to fill a 100 by 100 square, measured so they sit exactly in the middle. */
function drawLetters(c: CanvasRenderingContext2D, letters: string) {
  c.font = `700 100px ${FONT}`;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  const m = c.measureText(letters);
  const width = m.actualBoundingBoxRight + m.actualBoundingBoxLeft || 1;
  const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 1;
  const fit = Math.min(94 / width, 84 / height);
  c.translate(50, 50);
  c.scale(fit, fit);
  c.fillText(
    letters,
    (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
    (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
  );
}

/** The company's mark on a clear square canvas. */
export function logoCanvas(company: Company, size: number, colour: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  drawLogo(canvas.getContext('2d')!, company, size, colour);
  return canvas;
}

let loading: Promise<void> | null = null;
let loaded = false;

/** True once lettering will come out in the right typeface. */
export const fontReady = () => loaded;

/** Loads the weights used on products. Resolves even if the font is missing. */
export function loadFont(): Promise<void> {
  loading ??= Promise.allSettled(
    [600, 700].map((weight) => document.fonts.load(`${weight} 20px ${FONT}`)),
  ).then(() => {
    loaded = true;
  });
  return loading;
}
