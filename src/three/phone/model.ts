import { Box3, type BufferGeometry, Group, type Material, Mesh, Vector3 } from 'three';
import { calmMotion } from '../../app/motion';
import { cameraLayout, edgeLayout, frontLayout } from '../../design/layout';
import type { StationId } from '../../design/stations';
import type { Company, Hex, PhoneDesign } from '../../design/types';
import { fontReady, loadFont } from '../logo';
import { solid } from '../solid';
import type { View } from '../view';
import { coverGlass, dome, surface } from '../surface';
import { backPanel, lidMarks } from './back';
import { buildBrand, flatFrom, isLight, taken } from './brand';
import { type Built, furnish, hasFront, isOpen, isWired } from './built';
import { buildCameras } from './camera';
import { buildDetails } from './details';
import { type Flaw, flawOf } from './flaws';
import { buildFrame, showWall } from './frame';
import { Interior } from './interior';
import { keysShown, readerKey, ringsOf } from './keys';
import { AJAR, openLid, wires } from './lid';
import { remark } from './marks';
import { backMaterial, isClear } from './pattern';
import { placeOf as placeOn } from './places';
import { buildScreen, lightScreen } from './screen';
import { Sections } from './sections';
import { type BodyShape, bodyShape } from './shape';
import { isSpot } from './spotlight';
import { type Focus, viewOf } from './views';

export type { Built } from './built';
export type { Focus } from './views';

const MM = 0.1;
/** Millimetres the cover glass moves forward when the phone is fully apart. */
const PANE_AWAY = 30;
/** How clearly it is seen then. */
const PANE_SEEN = 0.26;

/** Something a label can point at. */
export type Part = 'lid' | { bench: StationId; page: string };

/** 0 for anything with a colour to show, up to 1 for a phone that is black all over. */
function darkness({ back, frame }: PhoneDesign): number {
  const light = (hex: Hex) =>
    Math.max(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
  const lightest = Math.max(light(back.colour), light(frame.colour));
  return Math.min(1, Math.max(0, 1.5 - lightest * 3.75));
}

/** Turns a part about an axis through a point that stays where it is. */
function turnAbout(part: Group, { hinge, axis, angle }: NonNullable<Flaw['glass']>) {
  part.setRotationFromAxisAngle(axis, angle);
  part.position.add(hinge.clone().sub(hinge.clone().applyAxisAngle(axis, angle)));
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
  /** What was asked for, and what is shown: a fault can change the colours. */
  private drawn!: PhoneDesign;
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
  /** How far the back stands open, 0 to 1, and how far it should. */
  private lidGoal = 0;
  private lidAt = 0;
  private stage: Built = 'body';
  /** A fault of the factory: which one, whether it is still there, and how it looks on this phone. */
  private fault: { id: string; there: boolean } | null = null;
  private flaw: Flaw | null = null;
  /** Where parts lie on this phone, as far as somebody has asked. */
  private places = new Map<string, Vector3>();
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
    this.drawn = design;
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

  /** Whether the back does not close, as on a first prototype, with cables hanging out of the gap. */
  get ajar() {
    return this.lidGoal > 0;
  }
  set ajar(open: boolean) {
    if (open === this.ajar) return;
    this.lidGoal = open ? 1 : 0;
    if (calmMotion()) this.lidAt = this.lidGoal;
    this.buildInside();
    this.spread();
    this.redraw();
  }

  /** How much of it has been put together so far. */
  get built() {
    return this.stage;
  }
  set built(stage: Built) {
    if (stage === this.stage) return;
    this.stage = stage;
    this.buildInside();
    this.spread();
    this.redraw();
  }

  /**
   * Shows a fault of the factory, by its id. When it has been put right it is no longer `there`, but the eye still
   * rests on the same place. Null for a phone that is as it was drawn.
   */
  showFault(id: string | null, there = true) {
    if (id === (this.fault?.id ?? null) && there === (this.fault?.there ?? true)) return;
    this.fault = id === null ? null : { id, there };
    this.build();
    this.redraw();
  }
  /** Where the fault is, in the scene. */
  readonly faultPlace = (): Vector3 => this.pointAt(this.flaw?.at ?? new Vector3());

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
    const swinging = this.swingLid(dt);
    const turning = this.interior.tick(dt) || swinging;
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

  /** True while the back is still on its way. */
  private swingLid(dt: number): boolean {
    const gap = this.lidGoal - this.lidAt;
    if (!gap) return false;
    this.lidAt = Math.abs(gap) < 0.004 ? this.lidGoal : this.lidAt + gap * (1 - Math.exp(-dt * 8));
    if (!this.lidAt) this.buildInside();
    this.spread();
    return true;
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
      flaw: this.flaw,
    });
  }

  /** Where a point of the phone, in millimetres from its middle, is in the scene. */
  pointAt(place: Vector3): Vector3 {
    this.group.updateWorldMatrix(true, false);
    return this.group.localToWorld(place.clone());
  }
  /** Where a part lies that a page of the lab is about, or the edge where a back stands open. */
  readonly placeOf = (part: Part, nth?: number): Vector3 => {
    const { design, shape } = this;
    if (part !== 'lid') {
      // Labels ask after every picture, and the layouts behind the answer are long sums.
      const key = `${part.bench}/${part.page}/${nth}`;
      const known = this.places.get(key) ?? placeOn(part.bench, part.page, design, shape, nth);
      this.places.set(key, known);
      return this.pointAt(known);
    }
    const { width, height, half } = shape;
    const gap = (this.lidAt * AJAR) / 2;
    return this.pointAt(new Vector3((-this.eyeSide() * width) / 2, height * 0.3, -half - gap));
  };
  /** The part inside that has the light, wherever it is on its way to. Null while the phone is closed. */
  markedPlace(): Vector3 | null {
    const { mark } = this.interior;
    return isSpot(this.focus) && mark
      ? new Box3().setFromObject(mark).getCenter(new Vector3())
      : null;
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
    const { shape, company, lit, sections } = this;
    this.places.clear();
    this.readFault();
    const { design } = this;
    const flaw = this.fault?.there ? this.flaw : null;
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
      [outer, places, front, frame, details, inside.unlock, flaw?.stuck],
      () => buildDetails(design, shape, flaw?.stuck),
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
    mark.position.z = shape.half + (flaw?.raise ?? 0);
    this.markFlaw(flaw);
    this.paint();
    this.ringKeys();
    this.buildInside();
    this.spread();
  }

  /** What the fault looks like on the phone as it is now. */
  private readFault() {
    const { fault, drawn, shape, sections } = this;
    this.design = drawn;
    this.flaw =
      fault &&
      flawOf(fault.id, { design: drawn, shape, eye: this.eyeSide() }, sections.get('brand'));
    if (fault?.there && this.flaw?.painted) this.design = this.flaw.painted;
  }

  /** Puts its marks on the front and on the back. */
  private markFlaw(flaw: Flaw | null) {
    const { sections, drawn } = this;
    const { body, display, camera, back, brand, front } = drawn;
    const from = [this.fault?.id, body, display, camera, back, brand, front, fontReady()];
    for (const side of ['front', 'back'] as const) {
      const marks = flaw?.[side];
      if (!marks) sections.drop(`flaw ${side}`);
      else
        sections.make(`flaw ${side}`, side === 'back' ? this.rear : this.group, from, () =>
          new Group().add(...marks()),
        );
    }
  }

  /** The inside is only made while it can be seen. */
  private buildInside() {
    const { design, shape, sections, interior } = this;
    const open = this.goal > 0 || this.at > 0;
    const lid = this.lidGoal > 0 || this.lidAt > 0;
    if (!open) sections.drop('pane');
    if (open || lid || isOpen(this.stage) || isClear(design)) interior.update(design, shape);
    else interior.drop();
    if (lid || isWired(this.stage))
      sections.make('wires', this.group, [design.body, this.eyeSide()], () =>
        wires(shape, this.eyeSide()),
      );
    else sections.drop('wires');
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
    const amiss = this.fault?.there ? this.flaw?.camera : undefined;
    const from = [place, camera, skin, reader, amiss];
    const cameras = this.sections.make('camera', this.rear, from, () => {
      const made = buildCameras(design, shape, amiss);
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
    this.rear.position.set(0, 0, -this.depth() * Math.pow(t, 0.9));
    const flaw = this.fault?.there ? this.flaw : null;
    openLid(this.rear, this.shape, this.eyeSide(), this.lidAt * AJAR + (flaw?.lid ?? 0));
    // It is out of the way by then, and would stand before a part that has the light.
    this.rear.visible = !isOpen(this.stage) && (!isSpot(this.focus) || t < 0.4);
    this.front.visible = hasFront(this.stage);
    this.front.position.set(0, 0, 17 * Math.pow(t, 1.2));
    this.front.rotation.set(0, 0, 0);
    if (flaw?.glass) turnAbout(this.front, flaw.glass);
    const keys = this.sections.get('details')?.getObjectByName('front');
    if (keys) keys.position.z = this.front.position.z;
    const details = this.sections.get('details');
    if (details) details.visible = hasFront(this.stage);
    const pane = this.sections.get('pane') as Mesh<BufferGeometry, Material> | undefined;
    if (pane) {
      pane.position.z = PANE_AWAY * t;
      pane.visible = t > 0;
      // It fades as it closes, or a grey veil lies on the screen until the last moment.
      pane.material.opacity = PANE_SEEN * t * t;
    }
    // Light falls between the layers once they are apart.
    this.group.userData.wallShadow = 1 - 0.6 * t;
    const cables = this.sections.get('wires');
    // Pulled out and away as the back closes.
    const loose = isWired(this.stage) ? 1 : this.lidAt;
    if (cables) {
      cables.position.x = -this.eyeSide() * 120 * (1 - loose) ** 2;
      cables.visible = loose > 0.2;
    }
    const seen = t > 0 || this.lidAt > 0 || isOpen(this.stage) || isClear(this.design);
    const frame = this.sections.get('frame');
    if (frame) showWall(frame as Mesh, seen);
    this.interior.setApart(t);
    this.interior.group.visible = seen;
    if (this.interior.lit) furnish(this.interior.lit.layers, this.stage);
  }

  /** Views from behind stand on the side where the camera is: 1 for the right, as seen from the front. */
  private eyeSide = () => (this.design.camera.place === 'right' ? 1 : -1);

  /** How far the back travels when the phone is apart, in millimetres. */
  private depth() {
    return 18 + Math.max(48, this.interior.reach);
  }
}
