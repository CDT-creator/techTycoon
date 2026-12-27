import { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { Lighting } from './lighting';

/** A small photo set that nobody sees, for pictures in menus, on shelves and on boxes. */
export interface Darkroom {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  lighting: Lighting;
}
let set: Darkroom | null = null;
let queue: Promise<unknown> = Promise.resolve();

function open(): Darkroom {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  const scene = new Scene();
  // A phone may take the graphics away between apps. The next picture gets a new set then.
  renderer.domElement.addEventListener('webglcontextlost', () => {
    if (set?.renderer === renderer) set = null;
  });
  return {
    renderer,
    scene,
    camera: new PerspectiveCamera(),
    lighting: new Lighting(renderer, scene),
  };
}

/** Lets the page draw and answer touches between pictures. */
const pause = () => new Promise((done) => setTimeout(done, 0));

/**
 * Takes one picture after another, all on the same set. It is kept for the whole
 * visit: the grain of leather and the like hold on to every renderer they were
 * ever drawn with, so opening a new one each time would fill the memory.
 */
export function inDarkroom<T>(take: (set: Darkroom) => T | Promise<T>): Promise<T> {
  const result = queue.then(() => take((set ??= open())));
  queue = result.then(pause, pause);
  return result;
}
