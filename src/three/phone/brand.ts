import {
  type CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PlaneGeometry,
} from 'three';
import { cameraLayout } from '../../design/layout';
import type { Company, PhoneDesign } from '../../design/types';
import { drawLogo, FONT } from '../logo';
import { canvasTexture, dome, surface } from '../surface';
import type { BodyShape } from './shape';

/** Millimetres above the back, so the print never flickers into it. */
const LIFT = 0.02;

/**
 * The logo and name as one block, and the small print under them. Seen from
 * behind, with z = 0 on the surface of the back.
 */
export function buildBrand(design: PhoneDesign, shape: BodyShape, company: Company | null): Group {
  const g = new Group();
  const print = design.brand.smallPrint.trim();
  const footer = print ? smallPrint(design, shape, print) : null;
  if (footer) g.add(footer.mesh);
  const block = company && layOut(design, company);
  if (!block) return g;
  const at = findSpot(design, shape, block, footer?.top ?? -Infinity);
  if (!at) return g;
  const mark = drawBlock(company, block, at.scale);
  for (const mesh of finishMark(design, mark, block.w * at.scale, block.h * at.scale)) {
    mesh.position.set(at.x, at.y, mesh.position.z);
    g.add(mesh);
  }
  return g;
}

/** How far in from the edge the back becomes flat, in whole millimetres. */
export const flatFrom = (shape: BodyShape) =>
  Math.ceil(Math.max(...shape.back.map((p) => p.inset)));

/** Dark print on a light back, and the other way round. */
export const isLight = (design: PhoneDesign) =>
  new Color(design.back.colour).getHSL({ h: 0, s: 0, l: 0 }).l > 0.45;

interface Block {
  w: number;
  h: number;
  /** Side of the square logo, 0 for none. */
  logo: number;
  /** Letter size of the name, 0 for none. */
  text: number;
  /** Name beside the logo rather than under it. */
  beside: boolean;
}

const LOGO_SIZE = { centre: 16, upper: 14, lower: 9, side: 8, none: 0 };
const NAME_FONT = (size: number) => `600 ${size}px ${FONT}`;

let ruler: CanvasRenderingContext2D | null = null;
function textWidth(text: string, size: number): number {
  ruler ??= document.createElement('canvas').getContext('2d')!;
  ruler.font = NAME_FONT(100);
  return (ruler.measureText(text).width * size) / 100;
}

function layOut({ brand }: PhoneDesign, company: Company): Block | null {
  const logo = LOGO_SIZE[brand.place] * brand.size;
  const named = brand.wordmark && company.name.trim() !== '';
  if (!logo && !named) return null;
  const beside = brand.place === 'lower' || brand.place === 'side';
  const text = named ? (logo ? logo * (beside ? 0.78 : 0.42) : 6 * brand.size) : 0;
  const wide = named ? textWidth(company.name, text) : 0;
  if (!named || !logo) return { w: logo || wide, h: logo || text, logo, text, beside };
  return beside
    ? { w: logo * 1.34 + wide, h: logo, logo, text, beside }
    : { w: Math.max(logo, wide), h: logo * 1.3 + text, logo, text, beside };
}

interface Area {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** What the camera and fingerprint reader use up, highest first. */
export function taken(design: PhoneDesign): Area[] {
  const { plates, lenses, flash, reader } = cameraLayout(design);
  const circles = [...lenses, flash, reader].flatMap((c) =>
    c ? [{ ...c, width: c.r * 2, height: c.r * 2 }] : [],
  );
  return [...plates, ...circles]
    .map(({ x, y, width, height }) => ({
      left: x - width / 2,
      right: x + width / 2,
      top: y + height / 2,
      bottom: y - height / 2,
    }))
    .sort((a, b) => b.bottom - a.bottom);
}

/** Where the block goes: the place asked for, moved or shrunk until nothing is in its way. */
function findSpot(design: PhoneDesign, shape: BodyShape, block: Block, floor: number) {
  const edge = flatFrom(shape) + 4;
  const place = design.brand.place;
  const bottom = Math.max(
    -shape.height / 2 + edge + (place === 'side' ? shape.radius * 0.25 : 5),
    floor + 3,
  );
  const areas = taken(design);
  let scale = Math.min(1, (shape.width - edge * 2) / block.w);
  for (let attempt = 0; attempt < 6; attempt++, scale *= 0.82) {
    const w = block.w * scale;
    const h = block.h * scale;
    const x = place === 'side' ? -shape.width / 2 + edge + shape.radius * 0.25 + w / 2 : 0;
    let y = {
      centre: 0,
      upper: shape.height * 0.25,
      lower: -Infinity,
      side: -Infinity,
      none: -Infinity,
    }[place];
    y = Math.max(y, bottom + h / 2);
    // Slide down past anything it touches.
    for (const area of areas) {
      const across = x + w / 2 + 3 > area.left && x - w / 2 - 3 < area.right;
      const down = y + h / 2 + 3 > area.bottom && y - h / 2 - 3 < area.top;
      if (across && down) y = area.bottom - 3 - h / 2;
    }
    if (y - h / 2 >= bottom - 0.01) return { x, y, scale };
  }
  return null;
}

/** White on clear, so it can be tinted, blurred or pressed in. */
function drawBlock(company: Company, block: Block, scale: number): HTMLCanvasElement {
  const margin = 1.5;
  const canvas = document.createElement('canvas');
  const px = Math.min(1024 / (Math.max(block.w, block.h) * scale + margin * 2), 22);
  canvas.width = Math.round((block.w * scale + margin * 2) * px);
  canvas.height = Math.round((block.h * scale + margin * 2) * px);
  const c = canvas.getContext('2d')!;
  c.scale(px, px);
  c.translate(margin, margin);
  c.scale(scale, scale);
  c.fillStyle = '#fff';
  if (block.logo) {
    c.save();
    c.translate(block.beside ? 0 : (block.w - block.logo) / 2, 0);
    drawLogo(c, company, block.logo, '#fff');
    c.restore();
  }
  if (block.text) {
    c.font = NAME_FONT(block.text);
    c.textBaseline = 'middle';
    c.textAlign = block.beside && block.logo ? 'right' : 'center';
    const x = block.beside && block.logo ? block.w : block.w / 2;
    const y = block.beside || !block.logo ? block.h / 2 : block.h - block.text / 2;
    c.fillText(company.name, x, y);
  }
  return canvas;
}

function finishMark(design: PhoneDesign, mark: HTMLCanvasElement, w: number, h: number): Mesh[] {
  const { brand } = design;
  const size = [w + 3, h + 3] as const;
  // Shiny marks are domed more than the back, so they always catch some light.
  const lean =
    brand.finish === 'mirror' || brand.finish === 'foil' ? 0.7 / Math.max(...size) : undefined;
  const plane = (m: MeshPhysicalMaterial | MeshBasicMaterial, lift = LIFT) => {
    m.transparent = true;
    m.depthWrite = false;
    const mesh = new Mesh(dome(new PlaneGeometry(...size), lean), m);
    // After the back, which may be see-through as well.
    mesh.renderOrder = 1;
    mesh.position.z = lift;
    return mesh;
  };
  const cut = canvasTexture(flatten(mark), false);
  const tint = new Color(brand.colour);
  switch (brand.finish) {
    case 'print':
      return [plane(new MeshPhysicalMaterial({ color: tint, roughness: 0.5, alphaMap: cut }))];
    case 'mirror': {
      const m = surface('metal', 'polished', brand.colour);
      m.setValues({ alphaMap: cut, normalMap: relief(mark, 5, 0.6) });
      return [plane(m)];
    }
    case 'foil': {
      const m = surface('metal', 'satin', brand.colour);
      // Not fully metal, so it keeps some colour of its own where it reflects the dark.
      m.setValues({ alphaMap: cut, metalness: 0.55, roughness: 0.24, anisotropy: 0.8 });
      m.anisotropyRotation = 0.8;
      return [plane(m)];
    }
    case 'engraved': {
      // Shades whatever is underneath, so it works across a pattern too.
      const m = surface('plastic', 'satin', '#000000');
      m.setValues({ alphaMap: cut, opacity: 0.5, normalMap: relief(mark, 6, -2.4) });
      return [plane(m)];
    }
    case 'glow': {
      const halo = new MeshBasicMaterial({
        color: tint,
        alphaMap: canvasTexture(flatten(soften(mark, 26)), false),
        opacity: 0.7,
        toneMapped: false,
      });
      const m = new MeshPhysicalMaterial({
        color: 0,
        emissive: tint,
        roughness: 0.3,
        alphaMap: cut,
      });
      return [plane(halo), plane(m, LIFT * 2)];
    }
  }
}

/** The mark on black, for use as an alpha map. */
function flatten(mark: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = mark.width;
  canvas.height = mark.height;
  const c = canvas.getContext('2d')!;
  c.fillRect(0, 0, mark.width, mark.height);
  c.drawImage(mark, 0, 0);
  return canvas;
}

/** A blurred copy at half the size. Uses a drop shadow, because Safari has no canvas filters. */
function soften(mark: HTMLCanvasElement, blur: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const [w, h] = [Math.ceil(mark.width / 2), Math.ceil(mark.height / 2)];
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.shadowColor = '#fff';
  c.shadowBlur = blur / 2;
  c.shadowOffsetX = w * 2;
  c.drawImage(mark, -w * 2, 0, w, h);
  return canvas;
}

/** Rounded edges for the mark: raised when `height` is positive, cut in when negative. */
function relief(mark: HTMLCanvasElement, blur: number, height: number): CanvasTexture {
  const canvas = soften(mark, blur);
  const c = canvas.getContext('2d')!;
  const { width, height: tall } = canvas;
  const image = c.getImageData(0, 0, width, tall);
  const { data } = image;
  const level = new Uint8Array(width * tall);
  for (let i = 0; i < level.length; i++) level[i] = data[i * 4 + 3]!;
  const slope = (height * 1.2) / 255;
  data.fill(128);
  for (let i = 3; i < data.length; i += 4) data[i - 1] = data[i] = 255;
  // The outermost pixels are always clear, so they can stay flat.
  for (let y = 1; y < tall - 1; y++)
    for (let i = y * width + 1; i < (y + 1) * width - 1; i++) {
      const nx = (level[i - 1]! - level[i + 1]!) * slope;
      const ny = (level[i + width]! - level[i - width]!) * slope;
      if (!nx && !ny) continue;
      const scale = 127.5 / Math.hypot(nx, ny, 1);
      data[i * 4] = 127.5 + nx * scale;
      data[i * 4 + 1] = 127.5 + ny * scale;
      data[i * 4 + 2] = 127.5 + scale;
    }
  c.putImageData(image, 0, 0);
  return canvasTexture(canvas, false);
}

/** Centred lines at the foot of the back. */
function smallPrint(
  design: PhoneDesign,
  shape: BodyShape,
  text: string,
): { mesh: Mesh; top: number } {
  const size = 2;
  const widest = shape.width * 0.72;
  const lines: string[] = [''];
  for (const word of text.split(/\s+/)) {
    const longer = `${lines[lines.length - 1]} ${word}`.trim();
    if (textWidth(longer, size) <= widest) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  const shown = lines.filter(Boolean).slice(0, 4);
  const h = shown.length * size * 1.45;
  const px = 12;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((widest + 2) * px);
  canvas.height = Math.round(h * px);
  const c = canvas.getContext('2d')!;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.scale(px, px);
  c.fillStyle = '#fff';
  c.font = NAME_FONT(size);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  shown.forEach((l, i) => c.fillText(l, (widest + 2) / 2, (i + 0.5) * size * 1.45));

  const m = new MeshPhysicalMaterial({
    color: isLight(design) ? 0x141416 : 0xf2f2f4,
    opacity: 0.62,
    roughness: 0.6,
    alphaMap: canvasTexture(canvas, false),
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(widest + 2, h), m);
  mesh.renderOrder = 1;
  const foot = -shape.height / 2 + flatFrom(shape) + 6;
  mesh.position.set(0, foot + h / 2, LIFT);
  return { mesh, top: foot + h };
}
