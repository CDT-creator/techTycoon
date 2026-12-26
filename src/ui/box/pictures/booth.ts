import {
  Group,
  type Object3D,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector2,
  Vector3,
  Quaternion,
  Box3,
} from 'three';
import type { Company, Hex, PhoneDesign } from '../../../design/types';
import { Contents } from '../../../three/box/items/contents';
import { BoxModel } from '../../../three/box/model';
import { boxSize } from '../../../three/box/size';
import { frame } from '../../../three/box/view';
import { placeCamera, type Studio, type View } from '../../../three/studio';
import { NOBODY, phoneKey } from './proofs';
import { Swatch, SWATCH_VIEW } from './swatch';

/** One picture to take: a box dressed in some way, as far open as it should be. */
export interface Shot {
  /** Two shots with the same key look the same. */
  key: string;
  design: PhoneDesign;
  open: number;
  view(design: PhoneDesign, model: BoxModel): View;
  /** Pixels, if not the usual shape of a card. */
  size?: Size;
  /** Where to hold the lamp, to catch a shine. Otherwise it hangs where the studio has it. */
  lamp?(design: PhoneDesign): Vector3;
}
interface Size {
  w: number;
  h: number;
}

/** Cards are at most 180 pixels wide, so this is sharp on a phone. */
const CARD: Size = { w: 360, h: 270 };
const REMEMBERED = 160;
/** Longest wait for the phone's own picture, which is printed on some boxes. */
const PATIENCE = 5000;

/** Every picture taken this session, so that coming back to a menu finds it ready. */
const album = new Map<string, Promise<string>>();
let holdUntil = 0;

/** Leaves the processor to whatever is moving, or to the player's finger, for a while. */
export function holdPictures(ms: number) {
  holdUntil = Math.max(holdUntil, performance.now() + ms);
}

/**
 * Photographs of boxes, papers and things for the option cards, taken one at a
 * time with a second box that nobody sees. It borrows the studio's renderer for
 * a moment and draws the real scene again before the screen is refreshed, so no
 * second graphics context is needed and every shader is already compiled.
 */
export class Booth {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera();
  private readonly key = new PointLight(0xffffff, 1000);
  private queue: Promise<unknown> = Promise.resolve();
  private gone = false;
  /** Keys of pictures that have been asked for and not taken yet. */
  private readonly waiting = new Set<string>();
  private box: BoxModel | null = null;
  private pictured = '';
  private readonly things = new Contents();
  private readonly swatch = new Swatch();

  private readonly phone: string;

  /** One for each phone: only the box may change after this. */
  constructor(
    private readonly studio: Studio,
    private readonly company: Company | null,
    design: PhoneDesign,
  ) {
    this.phone = phoneKey(design, company);
  }

  boxShot(shot: Shot): Promise<string> {
    return this.once(`box ${shot.key}`, async () => {
      const { design } = shot;
      this.box ??= new BoxModel(design, this.company);
      const waiting = this.printed(design);
      this.box.update(design, this.company);
      await waiting;
      if (this.gone) return '';
      this.box.open = shot.open;
      // Long enough to get there from anywhere.
      this.box.tick(99);
      return this.take(this.box.group, shot.view(design, this.box), shot.size, shot.lamp?.(design));
    });
  }

  /** Something that goes in the box, lying on a table. */
  thingShot(id: string, d: PhoneDesign): Promise<string> {
    const design = { ...d, box: { ...d.box, contents: [id] } };
    // Accessories are pale or dark to go with the box.
    return this.once(`thing ${id} ${d.box.colour}`, () => {
      const size = boxSize(design);
      this.things.update(design, this.company ?? NOBODY, size, size.h);
      const start = { position: new Vector3(), turn: new Quaternion() };
      this.things.place(1, start, 0, 0);
      this.things.group.updateMatrixWorld(true);
      const bounds = new Box3();
      for (const thing of this.things.group.children)
        if (thing instanceof Group) bounds.expandByObject(thing);
      return this.take(this.things.group, frame(bounds, 0.42, 0.86, 1.16));
    });
  }

  /** A sheet of paper lifting off a piece of the board, in the colour of the box. */
  paperShot(stock: string, colour: Hex): Promise<string> {
    return this.once(`paper ${stock} ${colour}`, () => {
      this.swatch.dress(stock, colour);
      return this.take(this.swatch.group, SWATCH_VIEW);
    });
  }

  dispose() {
    this.gone = true;
    // Whoever asks for these next has to take them.
    for (const key of this.waiting) album.delete(key);
    this.box?.dispose();
    this.things.dispose();
    this.swatch.dispose();
  }

  private once(name: string, make: () => string | Promise<string>): Promise<string> {
    const key = name + this.phone;
    const known = album.get(key);
    if (known) {
      // Asked for again: move it to the end of the queue for being forgotten.
      album.delete(key);
      album.set(key, known);
      return known;
    }
    const url = this.queue.then(async () => {
      await this.turn();
      const picture = this.gone ? '' : await make();
      this.waiting.delete(key);
      return picture;
    });
    this.queue = url.catch(() => !this.gone && this.forget(key));
    this.waiting.add(key);
    album.set(key, url);
    if (album.size > REMEMBERED) album.delete(album.keys().next().value!);
    return url;
  }

  private forget(key: string) {
    this.waiting.delete(key);
    album.delete(key);
  }

  /** Waits for a quiet moment, so scrolling and dragging stay smooth. */
  private async turn() {
    do {
      const left = Math.max(16, holdUntil - performance.now());
      await new Promise((done) => setTimeout(done, left));
    } while (!this.gone && performance.now() < holdUntil);
  }

  /** Resolves once the pictures of the phone that this box is printed with are ready. */
  private printed({ box }: PhoneDesign): Promise<void> | null {
    const wanted = box.art === 'device' || box.art === 'pair' ? box.art : this.pictured;
    if (wanted === this.pictured) return null;
    this.pictured = wanted;
    const { userData } = this.box!.group;
    return new Promise<void>((done) => {
      const late = setTimeout(done, PATIENCE);
      // Drawn again once straight away, for the change itself.
      let first = true;
      userData.redraw = () => {
        if (first) {
          first = false;
          return;
        }
        clearTimeout(late);
        done();
      };
    }).finally(() => delete userData.redraw);
  }

  private take(subject: Object3D, view: View, size = CARD, lamp?: Vector3): string {
    const { renderer, scene, camera } = this.studio;
    const { domElement } = renderer;
    const w = Math.min(size.w, domElement.width);
    const h = Math.min(size.h, domElement.height);
    this.scene.environment = scene.environment;
    this.scene.environmentRotation.set(0, view.yaw, 0);
    this.key.position.set(-15, 16, 13).applyAxisAngle(this.key.up, view.yaw);
    if (lamp) this.key.position.copy(lamp);
    this.scene.add(this.key, subject);
    placeCamera(this.camera, view, { w, h });

    const ratio = renderer.getPixelRatio();
    renderer.setViewport(0, 0, w / ratio, h / ratio);
    renderer.setScissor(0, 0, w / ratio, h / ratio);
    renderer.setScissorTest(true);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.drawImage(domElement, 0, domElement.height - h, w, h, 0, 0, w, h);
    this.scene.remove(subject);

    const all = renderer.getSize(new Vector2());
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, all.x, all.y);
    renderer.render(scene, camera);
    return canvas.toDataURL('image/webp', 0.9);
  }
}
