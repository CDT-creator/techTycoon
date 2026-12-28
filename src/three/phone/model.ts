import { type BufferGeometry, Group, type Material, Mesh } from 'three';
import { calmMotion } from '../../app/motion';
import { cameraLayout, edgeLayout, frontLayout } from '../../design/layout';
import type { Company, Hex, PhoneDesign } from '../../design/types';
import { fontReady, loadFont } from '../logo';
import { solid } from '../solid';
import type { View } from '../view';
import { coverGlass, dome, surface } from '../surface';
import { backPanel, lidMarks } from './back';
import { buildBrand, flatFrom, isLight, taken } from './brand';
import { buildCameras } from './camera';
import { buildDetails } from './details';
import { buildFrame, showWall } from './frame';
import { Interior } from './interior';
import { keysShown, readerKey, ringsOf } from './keys';
import { remark } from './marks';
import { backMaterial, isClear } from './pattern';
import { buildScreen, lightScreen } from './screen';
import { Sections } from './sections';
import { type BodyShape, bodyShape } from './shape';
import { isSpot } from './spotlight';
import { type Focus, viewOf } from './views';

export type { Focus } from './views';

const MM = 0.1;
/** Millimetres the cover glass moves forward when the phone is fully apart. */
const PANE_AWAY = 30;
/** How clearly it is seen then. */
const PANE_SEEN = 0.26;

/** 0 for anything with a colour to show, up to 1 for a phone that is black all over. */
function darkness({ back, frame }: PhoneDesign): number {
  const light = (hex: Hex) =>
    Math.max(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
  const lightest = Math.max(light(back.colour), light(frame.colour));
  return Math.min(1, Math.max(0, 1.5 - lightest * 3.75));
}

/** The 3D phone for a design. One unit is a centimetre. */
export class PhoneModel {
  readonly group = new Group();
  /** Told when the phone has caught up with a change on its own, a moment after it was made. */
  onRebuilt: (() => void) | null = null;
  /** Screen and front keys, moving forwards as one when the phone comes apart. */
  private front = new Group();
  /** Back, camera and logo, seen from behind. */
  private rear = new Group();
  private spare = new Group();
  private sections = new Sections();
  private interior = new Interior(() => {
    this.spread();
    this.redraw();
    this.onRebuilt?.();
  });
  private design!: PhoneDesign;
  private company: Company | null = null;
  private shape!: BodyShape;
  private lit = true;
  /** What the stage was last asked to show, and the lines of light round keys that go with it. */
  private focus: Focus = 'whole';
  private rings = new Group();
  private goal = 0;
  private at = 0;
  private speed = 0;
  private gone = false;

  constructor(design: PhoneDesign, company: Company | null = null) {
    this.group.scale.setScalar(MM);
    this.rear.rotation.y = Math.PI;
    this.group.add(this.front, this.rear, this.interior.group, this.rings);
    this.update(design, company);
    if (!fontReady())
      void loadFont().then(() => this.gone || this.update(this.design, this.company));
  }

  update(design: PhoneDesign, company: Company | null = this.company) {
    this.design = design;
    this.company = company;
    this.shape = bodyShape(design);
    this.group.userData.dark = darkness(design);
    this.build();
    this.redraw();
  }

  /** Turns to a part: the phone opens for what is inside, and light goes on where it matters. */
  show(focus: Focus) {
    this.focus = focus;
    this.interior.show(isSpot(focus) ? focus : null);
    this.ringKeys();
    this.apart = isSpot(focus) || focus === 'inside' ? 1 : 0;
  }

  get apart() {
    return this.goal;
  }
  set apart(t: number) {
    this.goal = Math.min(1, Math.max(0, t));
    if (calmMotion()) this.at = this.goal;
    this.buildInside();
    this.spread();
    this.redraw();
  }

  get screenOn() {
    return this.lit;
  }
  set screenOn(on: boolean) {
    if (on === this.lit) return;
    this.lit = on;
    this.build();
    this.redraw();
  }

  tick(dt: number): boolean {
    const turning = this.interior.tick(dt);
    const gap = this.goal - this.at;
    if (Math.abs(gap) < 0.0005 && Math.abs(this.speed) < 0.001) {
      if (gap === 0) return turning;
      this.at = this.goal;
      this.speed = 0;
    } else {
      // A damped spring: starts gently and never overshoots.
      this.speed += (gap * 46 - this.speed * 13.6) * dt;
      this.at += this.speed * dt;
    }
    this.spread();
    return turning || this.at !== this.goal;
  }

  /** Where to put the camera to look at a part. */
  viewOf(part: Focus): View {
    const { design, shape, interior } = this;
    return viewOf(part, {
      design,
      shape,
      ahead: PANE_AWAY,
      behind: this.depth(),
      lit: interior.lit,
      logo: this.sections.get('brand'),
    });
  }

  dispose() {
    this.gone = true;
    this.interior.drop();
    remark(this.rings, []);
    this.sections.dropAll();
  }

  private redraw() {
    this.group.userData.redraw?.();
  }

  private build() {
    const { design, shape, company, lit, sections } = this;
    const { body, display, frame, front, details, brand, inside, year } = design;
    const outer = [body, display.curve];
    const size = { width: shape.width, height: shape.height, radius: shape.radius };

    sections.make('frame', this.group, [outer, frame], () => buildFrame(design, shape));
    sections.make('glass', this.front, [outer, front.colour], () => {
      const g = dome(solid({ ...size, profile: shape.glass, capFront: true, capBack: true }));
      const glass = new Mesh(g, coverGlass(front.colour));
      // A hair lower, so its curved edge never cuts through the coarser screen on top.
      glass.position.z = -0.05;
      return glass;
    });
    // How bright and how smooth it is changes no shape, and is dragged along a dial.
    const { brightness: _nits, refresh: _hertz, ...screen } = display;
    const face = sections.make(
      'screen',
      this.front,
      [outer, screen, front, inside.unlock, year, lit],
      () => buildScreen(design, shape, lit),
    );
    if (lit) lightScreen(face, design);
    // The layouts say where everything is, so a larger battery or a sharper screen builds nothing.
    const places = [edgeLayout(design), frontLayout(design), display.cutout];
    sections.make(
      'details',
      this.group,
      [outer, places, front, frame, details, inside.unlock],
      () => buildDetails(design, shape),
    );
    sections.make('panel', this.rear, [outer], () => new Mesh(backPanel(shape)));
    sections.make('lid', this.rear, [outer, details.openBack], () =>
      details.openBack ? lidMarks(shape) : new Group(),
    );
    this.buildCamera();
    const outline = [body.width, body.height, body.radius, flatFrom(shape)];
    const brandKey = [outline, brand, taken(design), isLight(design), company, fontReady()];
    const mark = sections.make('brand', this.rear, brandKey, () =>
      buildBrand(design, shape, company),
    );
    mark.position.z = shape.half;
    this.paint();
    this.ringKeys();
    this.buildInside();
    this.spread();
  }

  /** The inside is only made while it can be seen. */
  private buildInside() {
    const { design, shape, sections, interior } = this;
    const open = this.goal > 0 || this.at > 0;
    if (!open) sections.drop('pane');
    if (open || isClear(design)) interior.update(design, shape);
    else interior.drop();
    if (!open) return;
    sections.make('pane', this.group, [design.body, design.display.curve], () => {
      const { width, height, radius } = shape;
      const m = surface('glass', 'gloss', '#e9f4f2');
      m.setValues({ transparent: true, depthWrite: false });
      const pane = new Mesh(
        solid({ width, height, radius, profile: shape.glass, capFront: true }),
        m,
      );
      pane.renderOrder = 2;
      return pane;
    });
  }

  /** Rings the keys that a page is about. */
  private ringKeys() {
    const { focus, design, shape } = this;
    const shown =
      focus === 'keys'
        ? keysShown(design)
        : focus === 'reader' && design.inside.unlock === 'side'
          ? readerKey(design)
          : null;
    remark(this.rings, shown ? ringsOf(shown, shape) : []);
  }

  /**
   * The camera takes the longest to make, so when only the thickness changes it
   * is moved rather than made again. The shape of the back is compared from its
   * own surface, which stays the same while a flat phone gets thicker.
   */
  private buildCamera() {
    const { design, shape } = this;
    const { body, display, camera, back, frame, inside } = design;
    const joined = camera.housing === 'bar' || camera.housing === 'step';
    const edge = shape.back.map((p) => [p.inset, p.z + shape.half].map((v) => v.toFixed(4)));
    const outline = [shape.width, shape.height, shape.radius];
    const place = joined ? [body, display.curve] : [outline, edge, cameraLayout(design)];
    const skin = joined ? frame : [back.material, back.finish];
    const reader = inside.unlock === 'rear' && back.colour;
    const cameras = this.sections.make('camera', this.rear, [place, camera, skin, reader], () => {
      const made = buildCameras(design, shape);
      made.userData.half = shape.half;
      return made;
    });
    cameras.position.z = shape.half - cameras.userData.half;
  }

  /** The back has its own step, so a new shape does not redraw the pattern. */
  private paint() {
    const { body, back } = this.design;
    // Kept on a mesh of its own that is never drawn.
    const skin = this.sections.make(
      'skin',
      this.spare,
      [body.width, body.height, back],
      () => new Mesh(undefined, backMaterial(this.design)),
    );
    (this.sections.get('panel') as Mesh).material = (skin as Mesh).material;
  }

  /** Moves the layers to where they belong for the current amount of `apart`. */
  private spread() {
    const t = this.at;
    // The back leaves first and goes furthest, so it always stays clear of the inside.
    this.rear.position.z = -this.depth() * Math.pow(t, 0.9);
    // It is out of the way by then, and would stand before a part that has the light.
    this.rear.visible = !isSpot(this.focus) || t < 0.4;
    this.front.position.z = 17 * Math.pow(t, 1.2);
    const keys = this.sections.get('details')?.getObjectByName('front');
    if (keys) keys.position.z = this.front.position.z;
    const pane = this.sections.get('pane') as Mesh<BufferGeometry, Material> | undefined;
    if (pane) {
      pane.position.z = PANE_AWAY * t;
      pane.visible = t > 0;
      // It fades as it closes, or a grey veil lies on the screen until the last moment.
      pane.material.opacity = PANE_SEEN * t * t;
    }
    // Light falls between the layers once they are apart.
    this.group.userData.wallShadow = 1 - 0.6 * t;
    const seen = t > 0 || isClear(this.design);
    const frame = this.sections.get('frame');
    if (frame) showWall(frame as Mesh, seen);
    this.interior.setApart(t);
    this.interior.group.visible = seen;
  }

  /** How far the back travels when the phone is apart, in millimetres. */
  private depth() {
    return 18 + Math.max(48, this.interior.reach);
  }
}
