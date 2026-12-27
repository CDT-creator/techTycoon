import type { Company, PhoneDesign } from '../design/types';
import { inDarkroom } from './darkroom';
import { loadFont } from './logo';
import { type Focus, PhoneModel } from './phone/model';
import { asUsual } from './phone/screen';
import { placeCamera, type View } from './view';

/** Pictures of phones for menus, the shelf and the box. */
export interface PhotoRequest {
  /** Pixels. */
  width: number;
  height: number;
  view: Focus | View;
  screenOn?: boolean;
}

const REMEMBERED = 80;
const album = new Map<string, Promise<string>>();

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
export async function photographCanvas(
  design: PhoneDesign,
  company: Company | null,
  { width, height, view, screenOn = true }: PhotoRequest,
): Promise<HTMLCanvasElement> {
  await loadFont();
  return inDarkroom(({ renderer, scene, camera, lighting }) => {
    // Whatever test picture the phone on the bench shows, this one is not part of it.
    const model = asUsual(() => {
      const made = new PhoneModel(design, company);
      made.screenOn = screenOn;
      return made;
    });
    try {
      scene.add(model.group);
      const from = typeof view === 'string' ? model.viewOf(view) : view;
      renderer.setPixelRatio(1);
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
    }
  });
}
