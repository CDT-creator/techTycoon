import { CanvasTexture, SRGBColorSpace } from 'three';
import type { Company } from '../../../design/types';
import { drawLogo, FONT } from '../../../three/logo';
import { CARTON } from './stack';

type Side = 'front' | 'top' | 'end';
const BOARD = '#c08f56';
const TAPE = '#d9b483';
const PX = 46;

const SIZE: Record<Side, [number, number]> = {
  front: [CARTON.x, CARTON.y],
  top: [CARTON.x, CARTON.z],
  end: [CARTON.z, CARTON.y],
};

/** One side of a carton: brown board, a strip of tape, and at the front a label with whose it is. */
export function cartonSide(side: Side, company: Company | null, name: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  const [w, h] = SIZE[side].map((cm) => Math.round(cm * PX)) as [number, number];
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  c.fillStyle = BOARD;
  c.fillRect(0, 0, w, h);
  // The flutes of the board show through a little.
  c.fillStyle = 'rgb(90 55 20 / 0.05)';
  for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 2, h);
  c.fillStyle = TAPE;
  if (side === 'top') c.fillRect(0, h * 0.41, w, h * 0.18);
  else if (side === 'end') c.fillRect(w * 0.41, 0, w * 0.18, h * 0.36);
  if (side === 'front') label(c, w, h, company, name);
  // Edges are worn darker, which keeps one carton apart from the next.
  c.strokeStyle = 'rgb(70 40 14 / 0.5)';
  c.lineWidth = 5;
  c.strokeRect(0, 0, w, h);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function label(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  company: Company | null,
  name: string,
) {
  const [left, top, wide, tall] = [w * 0.3, h * 0.26, w * 0.6, h * 0.48];
  c.fillStyle = '#f4efe4';
  c.fillRect(left, top, wide, tall);
  const ink = '#2b2620';
  c.save();
  c.translate(left + tall * 0.18, top + tall * 0.18);
  if (company) drawLogo(c, company, tall * 0.64, company.colour);
  c.restore();
  const text = left + tall;
  const room = wide - tall - 10;
  c.fillStyle = ink;
  c.textBaseline = 'middle';
  c.font = `700 ${tall * 0.27}px ${FONT}`;
  c.fillText(name, text, top + tall * 0.34, room);
  // Lines for the small print.
  c.globalAlpha = 0.55;
  c.fillRect(text, top + tall * 0.6, room * 0.9, 4);
  c.fillRect(text, top + tall * 0.75, room * 0.6, 4);
  c.globalAlpha = 1;
}
