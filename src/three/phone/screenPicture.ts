import {
  CanvasTexture,
  type Mesh,
  type MeshPhysicalMaterial,
  type Object3D,
  SRGBColorSpace,
} from 'three';
import { catalog, pick } from '../../design/catalog';
import { screenBox } from '../../design/layout';
import type { PhoneDesign } from '../../design/types';
import { paintAgainWithFont } from './camera';
import { roomOn } from './fronts/face';
import { canvas } from './papers/sheet';
import { paintFace } from './screenFace';
import { paintWallpaper } from './screenPapers';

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

/** How early screens mixed the colours they lacked: neighbouring dots take turns, in fours. */
const TURNS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Sixteen steps of red, green and blue, which was all that a screen of 2007 had. */
function fewColours(c: CanvasRenderingContext2D, w: number, h: number) {
  const picture = c.getImageData(0, 0, w, h);
  const { data } = picture;
  for (let i = 0; i < data.length; i++) {
    if (i % 4 === 3) continue;
    const dot = i >> 2;
    const turn = TURNS[((dot % w) % 4) + (Math.floor(dot / w) % 4) * 4]!;
    data[i] = Math.floor(data[i]! / 17 + (turn + 0.5) / 16) * 17;
  }
  c.putImageData(picture, 0, 0);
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
  if (design.year < 2010 && seen < w) fewColours(c, pw, ph);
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
export function screenTexture(design: PhoneDesign): CanvasTexture {
  const { wallpaper, wallpaperColour, panel, resolution } = design.display;
  const { year } = design;
  const { w, h } = pictureSize(design);
  const finger = design.inside.unlock === 'underScreen' || design.inside.unlock === 'faceAndUnder';
  const shown = show && [show.name, show.close, show.by?.(design)].join();
  const what = `${shown ?? ''}${bare && !show?.paint ? ' bare' : ''}`;
  const room = JSON.stringify(roomOn(design));
  const key = [
    wallpaper,
    wallpaperColour,
    panel,
    resolution,
    room,
    year,
    finger,
    w,
    h,
    what,
  ].join();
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
