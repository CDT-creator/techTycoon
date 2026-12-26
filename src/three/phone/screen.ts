import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  MeshPhysicalMaterial,
  SRGBColorSpace,
} from 'three';
import type { PhoneDesign } from '../../design/types';
import { outline } from '../solid';
import { type BodyShape, insetAt } from './shape';

/** The lit area: follows the curve of the glass, so waterfall edges work. */
export function screenGeometry(design: PhoneDesign, shape: BodyShape): BufferGeometry {
  const { bezelSide, bezelTop, bezelBottom } = design.display;
  const w = shape.width - bezelSide * 2;
  const h = shape.height - bezelTop - bezelBottom;
  const cy = (bezelBottom - bezelTop) / 2;
  const r = Math.max(0.5, shape.radius - Math.max(bezelSide, Math.min(bezelTop, bezelBottom)));
  const square = bezelTop > 6 || bezelBottom > 6;
  const rings = [0, 0.4, 0.9, 1.6, 2.5, 3.6, 5, 7];
  const pos: number[] = [0, cy, shape.half + 0.02];
  const uv: number[] = [0.5, 0.5];
  const idx: number[] = [];
  let count = 0;
  rings.forEach((inset, ri) => {
    const ring = outline(w - inset * 2, h - inset * 2, Math.max(square ? 0.4 : r - inset, 0.05), 2.5);
    count = ring.length;
    for (const p of ring) {
      const y = p.y + cy;
      pos.push(p.x, y, shape.frontZ(insetAt(p.x, y, shape.width, shape.height, shape.radius)) + 0.03);
      uv.push(p.x / w + 0.5, p.y / h + 0.5);
    }
    const start = 1 + ri * count;
    if (ri > 0)
      for (let k = 0; k < count; k++) {
        const n = (k + 1) % count;
        const o = start - count;
        idx.push(o + k, o + n, start + n, o + k, start + n, start + k);
      }
  });
  const last = 1 + (rings.length - 1) * count;
  for (let k = 0; k < count; k++) idx.push(0, last + k, last + ((k + 1) % count));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Draws the lock screen. */
export function screenTexture(design: PhoneDesign): CanvasTexture {
  const { bezelSide, bezelTop, bezelBottom, wallpaperColour } = design.display;
  const w = 512;
  const mm = w / (design.body.width - bezelSide * 2);
  const h = Math.round((design.body.height - bezelTop - bezelBottom) * mm);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  const base = new Color(wallpaperColour);
  const tone = (dh: number, l: number) => {
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    return `#${new Color().setHSL((hsl.h + dh + 1) % 1, hsl.s, l).getHexString()}`;
  };
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, tone(0.03, 0.86));
  sky.addColorStop(1, tone(0, 0.55));
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    const y = h * (0.5 + i * 0.11);
    const g = c.createLinearGradient(0, y - 60, 0, y + 260);
    g.addColorStop(0, tone(-0.015 * i, 0.62 - i * 0.085));
    g.addColorStop(1, tone(-0.02 * i, 0.4 - i * 0.07));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, y + 40 * Math.sin(i * 2));
    c.bezierCurveTo(w * 0.3, y - 90 + i * 22, w * 0.62, y + 110 - i * 30, w, y - 36 + i * 9);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,.96)';
  c.textAlign = 'center';
  c.font = '600 122px "Instrument Sans Variable", sans-serif';
  c.fillText('9:41', w / 2, h * 0.215);
  c.font = '500 27px "Instrument Sans Variable", sans-serif';
  c.fillText('Tuesday 14 April', w / 2, h * 0.245);
  c.fillStyle = 'rgba(255,255,255,.8)';
  c.beginPath();
  c.roundRect(w / 2 - 80, h - 20, 160, 7, 4);
  c.fill();
  if (design.display.cutout !== 'none') {
    c.fillStyle = '#000';
    c.beginPath();
    c.arc(w / 2, 4.6 * mm, 1.9 * mm, 0, 7);
    c.fill();
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function screenMaterial(map: CanvasTexture): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 1,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  });
}
