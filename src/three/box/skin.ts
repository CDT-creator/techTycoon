import { CanvasTexture, Color, MeshPhysicalMaterial, SRGBColorSpace } from 'three';
import type { BoxDesign, Company, Hex, PhoneDesign } from '../../design/types';
import { grain } from '../grain';
import { fontReady } from '../logo';
import { type Area, type Artwork, drawFace, type Pass, type Picture } from './artwork';
import { mix, multiply, readable } from './colour';
import { drawInfo, drawSpine, drawUnderside, type LabelText, labelText } from './label';
import { grainTile, normalMap, TILE_CM, TILE_PX } from './paperGrain';
import { tileNoise } from './noise';
import { Sheet } from './sheet';
import { type PaperLook, paperLook, trayLook } from './stock';

/** Where each kind of print goes on a style, in centimetres. */
export interface Prints {
  face: { w: number; h: number; frame: Area };
  /** Length and depth of the four sides, for styles that print them. */
  sides: { w: number; h: number; d: number } | null;
  back: { w: number; h: number; frame: Area };
  /** The message panel inside the box. */
  note: { w: number; h: number; frame: Area };
}

/** A canvas and its texture, repainted only when what it shows has changed. */
class Print {
  readonly sheet: Sheet;
  readonly texture: CanvasTexture;
  private shown = '';

  constructor(private coloured: boolean) {
    // Masks are read back to make relief from them.
    this.sheet = new Sheet(!coloured);
    this.texture = new CanvasTexture(this.sheet.canvas);
    if (coloured) this.texture.colorSpace = SRGBColorSpace;
    this.texture.anisotropy = 8;
  }

  /** Returns true if it was repainted. */
  paint(key: unknown, w: number, h: number, draw: (s: Sheet) => void): boolean {
    const wanted = JSON.stringify([key, w, h, fontReady()]);
    if (wanted === this.shown) return false;
    this.shown = wanted;
    // The size of a texture is fixed once it has been sent.
    if (this.sheet.resize(w, h, this.coloured ? 1024 : MASK)) this.texture.dispose();
    draw(this.sheet);
    this.texture.needsUpdate = true;
    return true;
  }
}

/** Masks are worked on pixel by pixel, so they are smaller than the ink to stay quick. */
const MASK = 640;

/** How far a sticker reaches down over the face of a sleeve, in centimetres. */
const SEALED = 1.1;

/** Ink, shine mask and relief for one printed surface. */
interface Press {
  material: MeshPhysicalMaterial;
  ink: Print;
  mask: Print;
  relief: CanvasTexture | null;
}

const press = (): Press => ({
  material: new MeshPhysicalMaterial(),
  ink: new Print(true),
  mask: new Print(false),
  relief: null,
});

/**
 * Every material of the box. Printed sheets are redrawn in place, at most once
 * a frame, so dragging a colour slider never rebuilds the model.
 */
export class Skin {
  private readonly face = press();
  private readonly sides = press();
  private readonly back = new Print(true);
  private readonly note = new Print(true);
  readonly paper = {
    face: this.face.material,
    side: this.sides.material,
    back: new MeshPhysicalMaterial(),
    plain: new MeshPhysicalMaterial(),
    inner: new MeshPhysicalMaterial({ vertexColors: true }),
    note: new MeshPhysicalMaterial({ vertexColors: true }),
    edge: new MeshPhysicalMaterial({ roughness: 0.9 }),
    tray: new MeshPhysicalMaterial({ vertexColors: true }),
    ribbon: new MeshPhysicalMaterial({ roughness: 0.6, sheen: 0.8, sheenRoughness: 0.35, side: 2 }),
    metal: new MeshPhysicalMaterial({ metalness: 1, roughness: 0.25 }),
  };
  private stale = false;
  private wanted: { d: PhoneDesign; company: Company; prints: Prints } | null = null;
  private pictures: { front: Picture | null; back: Picture | null; key: string } = {
    front: null,
    back: null,
    key: '',
  };

  update(d: PhoneDesign, company: Company, prints: Prints) {
    this.wanted = { d, company, prints };
    this.stale = true;
  }

  setPictures(front: Picture | null, back: Picture | null, key: string) {
    this.pictures = { front, back, key };
    this.stale = true;
  }

  /** Brings the materials up to date. Returns true if anything may look different. */
  paint(): boolean {
    if (!this.stale || !this.wanted) return false;
    this.stale = false;
    const { d, company, prints } = this.wanted;
    const { box } = d;
    const look = paperLook(box.stock);
    const text = labelText(d, company);
    const paper = printed(box.colour, look);
    const ink = readable(printed(box.accent, look), paper, 1.35);

    this.paintPlain(box, look, paper);
    this.paintFace(box, look, paper, ink, text, prints);
    if (prints.sides) this.paintSides(box, look, paper, ink, text, prints.sides);

    const { back, note } = prints;
    const small = readable(ink, paper, 3);
    this.back.paint([paper, small, box.stock, text], back.w, back.h, (s) => {
      ground(s, paper, look);
      drawUnderside(s, text, back.frame, small);
    });
    dress(this.paper.back, look, this.back.texture);

    const inside = printed(box.inside, look);
    const words = readable(box.accent, inside, 3);
    this.note.paint([inside, words, box.stock, box.message, company], note.w, note.h, (s) => {
      ground(s, inside, look);
      drawMessage(s, box.message, note.frame, words);
    });
    dress(this.paper.note, look, this.note.texture);
    return true;
  }

  dispose() {
    for (const p of [this.face, this.sides]) {
      p.ink.texture.dispose();
      p.mask.texture.dispose();
      p.relief?.dispose();
    }
    this.back.texture.dispose();
    this.note.texture.dispose();
    for (const m of Object.values(this.paper)) m.dispose();
  }

  private paintPlain(box: BoxDesign, look: PaperLook, paper: Hex) {
    const { plain, inner, edge, tray, ribbon, metal } = this.paper;
    dress(plain, look, null, paper);
    dress(inner, look, null, printed(box.inside, look));
    edge.color.set(look.core);
    const t = trayLook(box.tray);
    dress(tray, t, null, printed(box.trayColour, t));
    ribbon.color.set(box.accent);
    ribbon.sheenColor.set(mix(box.accent, '#ffffff', 0.4));
    ribbon.normalMap = grain('weave').normal;
    ribbon.normalScale.setScalar(0.5);
    metal.color.set('#d9d9dc');
  }

  private paintFace(
    box: BoxDesign,
    look: PaperLook,
    paper: Hex,
    ink: Hex,
    text: LabelText,
    prints: Prints,
  ) {
    const { face } = prints;
    const { front, back, key } = this.pictures;
    const claimsFrom = box.style === 'sleeve' && box.seal === 'sticker' ? SEALED : 0;
    const art: Artwork = {
      art: box.art,
      pattern: box.pattern,
      name: text.name,
      company: text.company,
      front,
      back,
      claims: text.claims,
      claimsFrom,
      frame: face.frame,
    };
    const what = [
      box.art,
      box.pattern,
      box.print,
      box.stock,
      text.name,
      text.company,
      text.claims,
      claimsFrom,
      key,
      face.frame,
    ];
    this.run(this.face, box, look, paper, ink, what, face.w, face.h, (s, pass) =>
      drawFace(s, art, pass),
    );
  }

  private paintSides(
    box: BoxDesign,
    look: PaperLook,
    paper: Hex,
    ink: Hex,
    text: LabelText,
    size: { w: number; h: number; d: number },
  ) {
    const { w, h, d } = size;
    const what = [box.print, box.stock, text, w, h, d];
    // One row for each side: right, top, left, bottom.
    this.run(this.sides, box, look, paper, ink, what, h, d * 4, (s, pass) => {
      drawSpine(s, text, { x: 0, y: 0, w: h, h: d }, pass.ink);
      if (pass.shape === null)
        drawInfo(s, text, { x: 0, y: d * 2, w: h, h: d }, readable(ink, paper, 3));
    });
  }

  /** Prints one surface: ink first, then whatever the finish needs. */
  private run(
    p: Press,
    box: BoxDesign,
    look: PaperLook,
    paper: Hex,
    ink: Hex,
    what: unknown,
    w: number,
    h: number,
    draw: (s: Sheet, pass: Pass) => void,
  ) {
    const { print } = box;
    p.ink.paint([what, paper, ink], w, h, (s) => {
      ground(s, paper, look);
      draw(s, inkPass(print, paper, ink));
    });
    const m = p.material;
    dress(m, look, p.ink.texture);
    m.needsUpdate = true;
    if (print === 'flat') return;

    const plain = shine(look.clearcoat, look.roughness, look.metalness);
    const special = print === 'foil' ? shine(0, 0.16, 1) : shine(1, 0.4, 0);
    const changed = p.mask.paint(what, w, h, (s) => {
      // An embossed mask is only read for its red, as height.
      s.fill(print === 'emboss' ? '#000000' : plain);
      if (print === 'emboss')
        draw(s, { ink: '#ffffff', soft: '#8c8c8c', shape: '#ffffff', clear: null });
      else if (print === 'foil')
        draw(s, { ink: special, soft: special, shape: plain, clear: plain });
      // Pictures shine less than lettering, or they vanish behind the light.
      else draw(s, { ink: special, soft: special, shape: shine(0.45, 0.4, 0), clear: null });
    });
    if (changed || !p.relief) {
      p.relief?.dispose();
      p.relief = new CanvasTexture(raise(p.mask.sheet, look, print));
      p.relief.anisotropy = 8;
    }
    m.normalMap = p.relief;
    m.normalScale.setScalar(1);
    if (print === 'emboss') return;
    m.roughnessMap = m.metalnessMap = m.clearcoatMap = p.mask.texture;
    m.roughness = m.metalness = m.clearcoat = 1;
    if (print === 'spotGloss') {
      m.clearcoatRoughness = 0.02;
      m.clearcoatNormalMap = p.relief;
    }
  }
}

/** Ink is see-through, so the paper colour shows in it, unless the stock needs opaque ink. */
function printed(colour: Hex, look: PaperLook): Hex {
  if (!look.tint) return colour;
  return look.opaque ? mix(colour, look.tint, 0.12) : multiply(colour, look.tint);
}

function ground(s: Sheet, paper: Hex, look: PaperLook) {
  s.fill(paper);
  const { specks } = grainTile(look.grain);
  if (specks) s.tile(specks, TILE_CM);
}

function inkPass(print: BoxDesign['print'], paper: Hex, ink: Hex): Pass {
  const behind = { flat: 0.16, foil: 0.75, emboss: 0.05, spotGloss: 0.05 }[print];
  return {
    ink,
    soft: mix(paper, ink, behind),
    shape: null,
    clear: print === 'foil' ? paper : null,
  };
}

/** Packs shine into one colour: red is clear coat, green roughness, blue metal. */
const shine = (coat: number, rough: number, metal: number) =>
  `rgb(${[coat, rough, metal].map((v) => Math.round(v * 255)).join(' ')})`;

/** Paper is never perfectly white; without this, pale boxes lose their edges. */
const ALBEDO = 0.8;

/** Sets a material to a paper, with either a printed sheet or a plain colour. */
function dress(
  m: MeshPhysicalMaterial,
  look: PaperLook,
  sheet: CanvasTexture | null,
  colour: Hex = '#ffffff',
) {
  const tile = grainTile(look.grain);
  const map = sheet ?? tile.flecked;
  if ((m.map === null) !== (map === null)) m.needsUpdate = true;
  m.map = map;
  m.color.set(colour).multiplyScalar(ALBEDO);
  m.roughness = look.roughness;
  m.metalness = look.metalness;
  m.clearcoat = look.clearcoat;
  m.clearcoatRoughness = look.clearcoatRoughness;
  m.iridescence = look.iridescence;
  m.roughnessMap = m.metalnessMap = m.clearcoatMap = m.clearcoatNormalMap = null;
  m.normalMap = tile.normal;
  m.normalScale.setScalar(look.relief);
  m.sheen = look.sheen;
  m.sheenRoughness = 0.4;
  m.sheenColor = new Color(colour).lerp(new Color(1, 1, 1), 0.12);
  // Rough paper has hardly any shine of its own, even seen edge on.
  m.specularIntensity = look.roughness > 0.5 ? 0.3 : 0.6;
}

/** Large, friendly lettering, as big as the panel allows. */
function drawMessage(s: Sheet, message: string, a: Area, ink: string) {
  const text = message.trim();
  if (!text) return;
  const width = a.w * 0.84;
  let style = { size: Math.min(2.4, a.h * 0.62), weight: 600, spacing: -0.035 };
  let lines = s.wrap(text, width, style);
  const tooBig = () =>
    lines.length * style.size * 1.12 > a.h * 0.72 || lines.some((l) => s.measure(l, style) > width);
  while (style.size > 0.35 && tooBig()) {
    style = { ...style, size: style.size * 0.92 };
    lines = s.wrap(text, width, style);
  }
  const step = style.size * 1.12;
  const first = a.y + a.h / 2 - ((lines.length - 1) * step) / 2 + style.size * 0.35;
  lines.forEach((line, i) =>
    s.text(line, a.x + a.w / 2, first + i * step, { ...style, align: 'center', colour: ink }),
  );
}

/**
 * The relief of a print, over the paper's own grain. Embossing pushes the paper
 * up. Foil and gloss press the grain flat and are never quite even, which is what
 * makes light run across them as the box turns.
 */
function raise(mask: Sheet, look: PaperLook, print: Exclude<BoxDesign['print'], 'flat'>) {
  const { width: w, height: h } = mask.canvas;
  const { data } = mask.c.getImageData(0, 0, w, h);
  const heights = new Float32Array(w * h);
  // Foil is marked by its metal (blue), gloss by its coat (red).
  const channel = print === 'foil' ? 2 : 0;
  const [low, high] =
    print === 'emboss'
      ? [0, 255]
      : [(print === 'foil' ? look.metalness : look.clearcoat) * 255, 255];
  const range = Math.max(1, high - low);
  for (let i = 0; i < heights.length; i++)
    heights[i] = Math.max(0, data[i * 4 + channel]! - low) / range;
  const reach = Math.max(2, Math.round(mask.scale * (print === 'emboss' ? 0.045 : 0.02)));
  soften(heights, w, h, reach);
  if (print === 'emboss') soften(heights, w, h, reach);

  const tile = grainTile(look.grain).heights;
  const step = TILE_PX / (TILE_CM * mask.scale);
  const rough = look.relief * mask.scale * 0.006;
  const sway = tileNoise(6, 41);
  const span = 16 * mask.scale;
  for (let y = 0, i = 0; y < h; y++) {
    const row = (Math.floor(y * step) % TILE_PX) * TILE_PX;
    for (let x = 0; x < w; x++, i++) {
      const at = heights[i]!;
      const paper = tile[row + (Math.floor(x * step) % TILE_PX)]! * rough;
      heights[i] =
        print === 'emboss'
          ? at * reach * 1.5 + paper
          : paper * (1 - at) + at * (sway(x / span, y / span) * mask.scale * 0.16 - 0.3);
    }
  }
  return normalMap(heights, w, h, 1, false);
}

/** Box blur across, then down. */
function soften(v: Float32Array, w: number, h: number, reach: number) {
  const line = (start: number, step: number, length: number) => {
    const copy = new Float32Array(length);
    for (let i = 0; i < length; i++) copy[i] = v[start + i * step]!;
    const at = (i: number) => copy[Math.min(length - 1, Math.max(0, i))]!;
    let sum = 0;
    for (let i = -reach; i <= reach; i++) sum += at(i);
    for (let i = 0; i < length; i++) {
      v[start + i * step] = sum / (reach * 2 + 1);
      sum += at(i + reach + 1) - at(i - reach);
    }
  };
  for (let y = 0; y < h; y++) line(y * w, 1, w);
  for (let x = 0; x < w; x++) line(x, w, h);
}
