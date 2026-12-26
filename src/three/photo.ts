import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { Company, PhoneDesign } from '../design/types';
import { loadFont } from './logo';
import { type Focus, PhoneModel } from './phone/model';
import { Lighting, placeCamera, type View } from './studio';

/**
 * Pictures of phones for menus, the shelf and the box. They are taken one at a
 * time on a small renderer of their own, which is let go when it has been idle.
 */
export interface PhotoRequest {
  /** Pixels. */
  width: number;
  height: number;
  view: Focus | View;
  screenOn?: boolean;
}

/** A picture on a clear background, as a URL for an `<img>`. Asking again gives the same one. */
export function photograph(
  design: PhoneDesign,
  company: Company | null,
  request: PhotoRequest,
): Promise<string> {
  const key = JSON.stringify([design.id, design.updatedAt, company, request]);
  let url = album.get(key);
  // Asked for again: move it to the end of the queue for being forgotten.
  if (url) album.delete(key);
  else {
    url = photographCanvas(design, company, request).then((c) => c.toDataURL('image/webp', 0.92));
    url.catch(() => album.delete(key));
  }
  album.set(key, url);
  if (album.size > REMEMBERED) album.delete(album.keys().next().value!);
  return url;
}

/** The same picture on a fresh canvas, for use as a texture. */
export function photographCanvas(
  design: PhoneDesign,
  company: Company | null,
  request: PhotoRequest,
): Promise<HTMLCanvasElement> {
  const result = queue.then(() => take(design, company, request));
  queue = result.then(pause, pause);
  return result;
}

const REMEMBERED = 80;
const IDLE_MS = 4000;
const album = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();
let set: {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  lighting: Lighting;
} | null = null;
let closing = 0;

/** Lets the page draw and answer touches between pictures. */
const pause = () => new Promise((done) => setTimeout(done, 0));

function open() {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(1);
  const scene = new Scene();
  return {
    renderer,
    scene,
    camera: new PerspectiveCamera(),
    lighting: new Lighting(renderer, scene),
  };
}

function close() {
  set?.lighting.dispose();
  set?.renderer.dispose();
  set?.renderer.forceContextLoss();
  set = null;
}

async function take(
  design: PhoneDesign,
  company: Company | null,
  { width, height, view, screenOn = true }: PhotoRequest,
) {
  await loadFont();
  clearTimeout(closing);
  set ??= open();
  const { renderer, scene, camera, lighting } = set;
  const model = new PhoneModel(design, company);
  model.screenOn = screenOn;
  const from = typeof view === 'string' ? model.viewOf(view) : view;
  try {
    scene.add(model.group);
    renderer.setSize(width, height, false);
    placeCamera(camera, from, { w: width, h: height });
    lighting.follow(from.yaw);
    renderer.render(scene, camera);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
    return canvas;
  } finally {
    scene.remove(model.group);
    model.dispose();
    closing = window.setTimeout(close, IDLE_MS);
  }
}
