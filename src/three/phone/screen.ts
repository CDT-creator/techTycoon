import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  type Object3D,
  SRGBColorSpace,
} from 'three';
import { catalog, pick } from '../../design/catalog';
import { frontLayout, notchEdge, screenBox } from '../../design/layout';
import type { PhoneDesign } from '../../design/types';
import { surface } from '../surface';
import {
  assemble,
  box,
  glassParts,
  loft,
  moved,
  paintAgainWithFont,
  part,
  solidParts,
} from './camera';
import { frontCamera, sensor } from './details';
import { paintFace } from './screenFace';
import { canvas, paintWallpaper } from './screenPapers';
import { type BodyShape, insetAt } from './shape';

export { paintWallpaper };

/** Older panels have washed-out colour and black that glows. On a test bench you look harder. */
function throughPanel(c: CanvasRenderingContext2D, w: number, h: number, design: PhoneDesign) {
  const panel = pick(catalog.panels, design.display.panel);
  const harder = show?.close ? 1.6 : 1;
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = `rgba(128,128,128,${((1 - panel.colour) * 0.4 * harder).toFixed(3)})`;
  c.fillRect(0, 0, w, h);
  if (panel.kind === 'lcd') {
    const lift = Math.round((1 - panel.contrast) * 50 * harder);
    c.globalCompositeOperation = 'screen';
    c.fillStyle = `rgb(${lift},${lift + 1},${Math.round(lift * 1.18)})`;
    c.fillRect(0, 0, w, h);
  }
  c.globalCompositeOperation = 'source-over';
}

const TALLEST = 1024;

/** Size of the picture. Kept to steps, so dragging a size slider reuses it. */
function pictureSize(design: PhoneDesign) {
  const { width, height } = screenBox(design);
  const shape = width / height;
  const h = shape > 1 ? Math.round(TALLEST / shape / 32) * 32 : TALLEST;
  const w = shape > 1 ? TALLEST : Math.round((TALLEST * shape) / 32) * 32;
  return { w: Math.max(w, 64), h: Math.max(h, 64) };
}

/** Something on the screen other than the lock screen, for a bench that tests the phone. */
export interface Show {
  /** Two shows with the same name look the same on the same phone. */
  name: string;
  /** What else about the phone changes how it looks, such as the glass over it. */
  by?(design: PhoneDesign): string;
  /** Painted instead of the lock screen. */
  paint?(c: CanvasRenderingContext2D, w: number, h: number, design: PhoneDesign): void;
  /** Painted over it, on the glass. */
  over?(c: CanvasRenderingContext2D, w: number, h: number, design: PhoneDesign): void;
  /** Seen from close by, so its pixels and its weak points show. */
  close?: boolean;
}
let show: Show | null = null;
let bare = false;

/** Changes what the phones under an object show, until it is called again with null. */
export function putOnScreen(next: Show | null, root: Object3D) {
  show = next;
  repaint(root);
}

/**
 * Leaves only a dim wallpaper on the lock screen, while an edge of the phone is what
 * matters. A large clock seen from the side reads as one more figure of the lab.
 */
export function bareScreen(on: boolean, root: Object3D) {
  if (on === bare) return;
  bare = on;
  repaint(root);
}

/** Runs something with the ordinary lock screen, for phones that are not on the bench. */
export function asUsual<T>(run: () => T): T {
  const [was, wasBare] = [show, bare];
  [show, bare] = [null, false];
  try {
    return run();
  } finally {
    [show, bare] = [was, wasBare];
  }
}

function repaint(root: Object3D) {
  root.traverse((o) => {
    const design = o.userData.screenOf as PhoneDesign | undefined;
    const material = (o as Mesh).material as MeshPhysicalMaterial;
    if (design && material.emissiveMap) material.emissiveMap = screenTexture(design);
  });
}

function paintPicture(design: PhoneDesign): HTMLCanvasElement {
  const { w, h } = pictureSize(design);
  const { across } = pick(catalog.resolutions, design.display.resolution);
  // From close by there seem to be fewer pixels, each of them larger.
  const near = show?.close ? Math.round(across / 2) : across;
  /** Pixels across that are painted: as many as there are, if they are so few that you can see them. */
  const seen = show?.close || near * 2 <= w ? Math.min(w, near) : w;
  const c = canvas(seen, Math.round((seen * h) / w));
  const [pw, ph] = [c.canvas.width, c.canvas.height];
  if (show?.paint) show.paint(c, pw, ph, design);
  else if (bare) paintBare(c, pw, ph, design);
  else c.drawImage(paintFace(design, pw, ph).canvas, 0, 0);
  throughPanel(c, pw, ph, design);
  const zoom = Math.floor(w / seen);
  if (zoom < 2 && !show?.over) return c.canvas;
  // Enlarged without smoothing, so every pixel keeps its edges.
  const large = canvas(pw * zoom, ph * zoom);
  large.imageSmoothingEnabled = false;
  large.drawImage(c.canvas, 0, 0, pw * zoom, ph * zoom);
  show?.over?.(large, pw * zoom, ph * zoom, design);
  return large.canvas;
}

function paintBare(c: CanvasRenderingContext2D, w: number, h: number, { display }: PhoneDesign) {
  paintWallpaper(c, w, h, display.wallpaper, display.wallpaperColour);
  c.fillStyle = 'rgb(0 0 0 / 0.45)';
  c.fillRect(0, 0, w, h);
}

const KEPT = 8;
const pictures = new Map<string, CanvasTexture>();

/** The lock screen as a texture. Remembered, so the same screen is only painted once. */
function screenTexture(design: PhoneDesign): CanvasTexture {
  const { wallpaper, wallpaperColour, panel, resolution, cutout } = design.display;
  const { year } = design;
  const era = [2013, 2017, 2020].filter((y) => year >= y).length;
  const { w, h } = pictureSize(design);
  const side = cutout === 'punchLeft' || cutout === 'punchRight' ? cutout : '';
  const finger = design.inside.unlock === 'underScreen' || design.inside.unlock === 'faceAndUnder';
  const shown = show && [show.name, show.close, show.by?.(design)].join();
  const what = `${shown ?? ''}${bare && !show?.paint ? ' bare' : ''}`;
  const key = [wallpaper, wallpaperColour, panel, resolution, side, era, finger, w, h, what].join();
  const old = pictures.get(key);
  if (old) {
    // Most recently used goes last.
    pictures.delete(key);
    pictures.set(key, old);
    return old;
  }
  const picture = paintPicture(design);
  const texture = new CanvasTexture(picture);
  if (!show && !bare)
    paintAgainWithFont(texture, () =>
      picture.getContext('2d')!.drawImage(paintPicture(design), 0, 0),
    );
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.userData.shared = true;
  pictures.set(key, texture);
  if (pictures.size > KEPT) {
    const [name, oldest] = pictures.entries().next().value!;
    // Only frees the graphics memory; a phone that still shows it uploads it again.
    oldest.dispose();
    pictures.delete(name);
  }
  return texture;
}

/** The lit area. Follows the curve of the glass, so waterfall edges work. */
function screenGeometry(design: PhoneDesign, shape: BodyShape): BufferGeometry {
  const { width: w, height: h, radius: r, y: cy } = screenBox(design);
  // Rows and columns bunch up towards the edges, where the glass bends.
  const bends = [0, 0.35, 0.8, 1.4, 2.1, 3, 4, 5.2, 7];
  const arc = Array.from(
    { length: 11 },
    (_, i) => r * (1 - Math.sin((i / 10) * (Math.PI / 2)) ** 0.8),
  );
  const rows = [...bends, ...arc, h / 2]
    .filter((d) => d <= h / 2)
    .sort((p, q) => p - q)
    .filter((d, i, all) => !i || d - all[i - 1]! > 0.04);
  const heights = [
    ...rows.map((d) => h / 2 - d),
    ...rows
      .slice(0, -1)
      .reverse()
      .map((d) => d - h / 2),
  ];
  const halfAt = (y: number) => {
    const into = Math.min(1, Math.max(0, (Math.abs(y) - (h / 2 - r)) / r));
    return w / 2 - r + r * (1 - into ** 2.5) ** 0.4;
  };
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const across = bends.length * 2 + 1;
  heights.forEach((y, row) => {
    const half = halfAt(y);
    for (let i = 0; i < across; i++) {
      const fromEdge = Math.min(half, bends[Math.min(i, across - 1 - i)] ?? half);
      const x = i < bends.length ? fromEdge - half : half - fromEdge;
      const z = shape.frontZ(insetAt(x, y + cy, shape.width, shape.height, shape.radius));
      position.push(x, y + cy, z + 0.03);
      uv.push(x / w + 0.5, y / h + 0.5);
      if (!row || !i) continue;
      const at = row * across + i;
      index.push(at - across - 1, at - 1, at, at - across - 1, at, at - across);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Brighter panels look brighter, within what a picture of a phone can show. 500 nits is about 0.9. */
const glowOf = (nits: number) => 0.62 + 0.39 * Math.log10(Math.max(nits, 100) / 100);

function panelMaterial(design: PhoneDesign, on: boolean): MeshPhysicalMaterial {
  const { kind } = pick(catalog.panels, design.display.panel);
  const m = new MeshPhysicalMaterial({
    // Switched off, an LCD is a dark grey sheet; an OLED is as black as its border.
    color: kind === 'lcd' ? 0x0f1013 : 0x030304,
    roughness: kind === 'lcd' ? 0.3 : 0.12,
    specularIntensity: 0.5,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  });
  if (!on) return m;
  m.emissive.set(0xffffff);
  m.emissiveMap = screenTexture(design);
  // The base would add a second reflection under the clear coat and turn black to grey.
  m.specularIntensity = 0;
  return m;
}

/** How bright a lit screen is. Quick enough for every step of a dial. */
export function lightScreen(screen: Object3D, design: PhoneDesign) {
  const lit = screen.children[0] as Mesh<BufferGeometry, MeshPhysicalMaterial>;
  lit.userData.screenOf = design;
  lit.material.emissiveIntensity = glowOf(design.display.brightness);
}

/** Glass over a notch, in the colour of the front. Follows the curve of the screen. */
function notchPatch(design: PhoneDesign, shape: BodyShape): Mesh | null {
  const edge = notchEdge(design);
  if (!edge) return null;
  const top = edge[0]![1] + 0.6;
  const rows = 5;
  const position: number[] = [];
  const index: number[] = [];
  edge.forEach(([x, low], i) => {
    for (let r = 0; r <= rows; r++) {
      const y = low + ((top - low) * r) / rows;
      position.push(
        x,
        y,
        shape.frontZ(insetAt(x, y, shape.width, shape.height, shape.radius)) + 0.05,
      );
    }
    if (!i) return;
    const [a, b] = [(i - 1) * (rows + 1), i * (rows + 1)];
    for (let r = 0; r < rows; r++) index.push(a + r, b + r, b + r + 1, a + r, b + r + 1, a + r + 1);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new Mesh(g, surface('glass', 'gloss', design.front.colour));
}

let hidden: MeshBasicMaterial | null = null;

/** Cameras and sensors that look out through the screen. */
function cutoutParts(design: PhoneDesign, shape: BodyShape): Mesh[] {
  const { cutout: kind } = design.display;
  const { cutout, selfie, sensors } = frontLayout(design);
  const at = (x: number, y: number) =>
    shape.frontZ(insetAt(x, y, shape.width, shape.height, shape.radius)) + 0.05;
  if (kind === 'under' && selfie) {
    // Only a faint patch shows where the pixels are spaced out over the camera.
    if (!hidden) {
      hidden = new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.1 });
      hidden.userData.shared = true;
    }
    const g = loft(
      box(selfie.r * 2, selfie.r * 2, selfie.r, 8),
      [
        { inset: 0, z: 0 },
        { inset: 0.05, z: 0 },
      ],
      { cap: true },
    );
    return [new Mesh(g.translate(selfie.x, selfie.y, at(selfie.x, selfie.y)), hidden)];
  }
  if (!cutout) return [];
  const solids: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  if (!notchEdge(design)) {
    const hole = loft(
      box(cutout.width, cutout.height, cutout.radius, 12),
      [
        { inset: 0, z: 0 },
        { inset: 0.05, z: 0 },
      ],
      { cap: true },
    );
    solids.push(
      part(hole.translate(cutout.x, cutout.y, at(cutout.x, cutout.y)), {
        colour: 0x020203,
        rough: 0.1,
      }),
    );
  }
  if (selfie) {
    const camera = frontCamera(selfie.r, design.front.selfie);
    const z = at(selfie.x, selfie.y) + 0.01;
    camera.solids.forEach((g) => solids.push(moved(g, selfie.x, selfie.y, z)));
    camera.glass.forEach((g) => glass.push(moved(g, selfie.x, selfie.y, z)));
  }
  for (const { x, y, r } of sensors) solids.push(...sensor(x, y, r, at(x, y) + 0.01));
  const shine = assemble(glass, glassParts);
  if (shine) shine.renderOrder = 1;
  return [assemble(solids, solidParts), shine].filter((m) => m !== null);
}

/** The screen and whatever looks out through it, seen from the front. */
export function buildScreen(design: PhoneDesign, shape: BodyShape, on: boolean): Group {
  const group = new Group();
  const lit = new Mesh(screenGeometry(design, shape), panelMaterial(design, on));
  lit.userData.screenOf = design;
  group.add(lit);
  const notch = notchPatch(design, shape);
  if (notch) group.add(notch);
  const parts = cutoutParts(design, shape);
  if (parts.length) group.add(...parts);
  return group;
}
