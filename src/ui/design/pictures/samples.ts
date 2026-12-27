import {
  Box3,
  DirectionalLight,
  Group,
  type Object3D,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { catalog, pick } from '../../../design/catalog';
import type { Company, Finish, Hex, PhoneDesign } from '../../../design/types';
import { loadFont } from '../../../three/logo';
import { buildBack } from '../../../three/phone/back';
import { buildCameras } from '../../../three/phone/camera';
import { dispose } from '../../../three/phone/model';
import { bodyShape } from '../../../three/phone/shape';
import { aim, Lighting, placeCamera, type View } from '../../../three/studio';
import type { Part } from '../paint';
import { rimShot, sheetShot } from './samplesPieces';

/**
 * Photographs of materials for the menus: the same surfaces under the same
 * lights as the phone itself. They are taken one at a time on a small renderer
 * of their own, which is let go when it has been idle, and kept for good.
 */
export interface Shot {
  width: number;
  height: number;
  /** Builds the subject in millimetres. */
  build(): Object3D;
  /** Given the finished subject, in centimetres. */
  view: View | ((subject: Object3D) => View);
  /** One hard light from low on the left, with the room turned down. */
  raking?: boolean;
}

const MM = 0.1;
/** Drawn this much larger and then shrunk, so that weave and brushing stay calm. */
const FINER = 2;
const IDLE_MS = 4000;
const REMEMBERED = 400;
const album = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();
let set: ReturnType<typeof open> | null = null;
let closing = 0;

function open() {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(FINER);
  const scene = new Scene();
  const rake = new DirectionalLight('#fff3e2', 2.2);
  rake.position.set(-14, 11, 9);
  scene.add(rake);
  return {
    renderer,
    scene,
    rake,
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

/** Lets the page draw and answer touches between pictures. */
const pause = () => new Promise((done) => setTimeout(done, 0));

function shoot(key: string, make: () => Shot): Promise<string> {
  let url = album.get(key);
  if (url) return url;
  url = queue.then(() => take(make()));
  queue = url.then(pause, pause);
  url.catch(() => album.delete(key));
  album.set(key, url);
  if (album.size > REMEMBERED) album.delete(album.keys().next().value!);
  return url;
}

async function take({ width, height, build, view, raking = false }: Shot): Promise<string> {
  await loadFont();
  clearTimeout(closing);
  set ??= open();
  const { renderer, scene, rake, camera, lighting } = set;
  rake.visible = raking;
  scene.environmentIntensity = raking ? 0.66 : 1;
  const subject = new Group();
  subject.scale.setScalar(MM);
  subject.add(build());
  subject.updateMatrixWorld(true);
  const from = typeof view === 'function' ? view(subject) : view;
  try {
    scene.add(subject);
    renderer.setSize(width, height, false);
    placeCamera(camera, from, { w: width, h: height });
    lighting.follow(from.yaw);
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d')!;
    c.imageSmoothingQuality = 'high';
    c.drawImage(renderer.domElement, 0, 0, width, height);
    return canvas.toDataURL('image/webp', 0.88);
  } finally {
    scene.remove(subject);
    dispose(subject);
    closing = window.setTimeout(close, IDLE_MS);
  }
}

export function samplePhoto(part: Part, id: string, finish: Finish, colour: Hex): Promise<string> {
  const material = pick(part === 'back' ? catalog.backs : catalog.frames, id);
  return shoot(`${part} ${material.id} ${finish} ${colour}`, () =>
    (part === 'back' ? sheetShot : rimShot)(material, finish, colour),
  );
}

/** The middle of the back, with its pattern but nothing else on it. */
export function patternPhoto(design: PhoneDesign): Promise<string> {
  const { back, body, brand } = design;
  const { width, height, radius, backCurve } = body;
  return shoot(`pattern ${JSON.stringify([width, height, radius, backCurve, back])}`, () => ({
    width: 230,
    height: 200,
    build: () =>
      buildBack({ ...design, brand: { ...brand, smallPrint: '' } }, bodyShape(design), null),
    // A little below the middle, where a two-tone back changes colour.
    view: aim(
      new Vector3(0, -height * MM * 0.07, 0),
      -0.12,
      0.05,
      width * MM * 0.94,
      width * MM * 0.82,
    ),
  }));
}

/** Everything that changes how the finished back looks. */
export const backKey = (d: PhoneDesign, company: Company | null) =>
  JSON.stringify([d.body, d.back, d.frame, d.camera, d.brand, d.inside.unlock, company]);

/** The finished back with its camera and logo: all of it, or close up on the logo. */
export function logoPhoto(
  design: PhoneDesign,
  company: Company | null,
  close: boolean,
): Promise<string> {
  const { width, height } = design.body;
  const size = close ? { width: 230, height: 200 } : { width: 200, height: 300 };
  return shoot(`${close ? 'logo' : 'rear'} ${backKey(design, company)}`, () => ({
    ...size,
    build: () => {
      const shape = bodyShape(design);
      return new Group().add(buildBack(design, shape, company), buildCameras(design, shape));
    },
    view: (subject) => {
      const whole = height * MM * 1.06;
      if (!close) return aim(new Vector3(), 0.12, 0.04, (whole * 2) / 3, whole);
      const spot = markOf(subject);
      const wide = Math.max(3, spot.width * 1.5, spot.height * 1.9);
      return aim(spot.at, 0.3, 0.12, wide, wide / 1.15);
    },
  }));

  /** The logo is the last thing put on the back. Without one, the middle will do. */
  function markOf(subject: Object3D) {
    const brand = subject.children[0]!.children[0]!.children[1]!;
    const box = new Box3();
    if (design.brand.place !== 'none' && brand.children.length)
      box.setFromObject(brand.children[brand.children.length - 1]!);
    if (box.isEmpty()) return { at: new Vector3(), width: (width * MM) / 2, height: 2 };
    const across = box.getSize(new Vector3());
    return { at: box.getCenter(new Vector3()), width: across.x, height: across.y };
  }
}
