import { Box3, Group, Material, Mesh, type Object3D, Texture, Vector3 } from 'three';
import { catalog, pick } from '../../design/catalog';
import { calmMotion } from '../../app/motion';
import { cameraLayout, edgeLayout, frontLayout } from '../../design/layout';
import type { Company, Hex, PhoneDesign } from '../../design/types';
import { fontReady, loadFont } from '../logo';
import { solid } from '../solid';
import { aim, type View } from '../studio';
import { dome, grainRound, materialFor, surface } from '../surface';
import { backPanel } from './back';
import { buildBrand, flatFrom, isLight, taken } from './brand';
import { buildCameras } from './camera';
import { buildDetails } from './details';
import { buildInside, type Inside } from './inside';
import { backMaterial, isClear } from './pattern';
import { buildScreen, lightScreen } from './screen';
import { type BodyShape, bodyShape } from './shape';

export type Focus =
  | 'whole'
  | 'front'
  | 'back'
  | 'profile'
  | 'camera'
  | 'top'
  | 'bottom'
  | 'keys'
  | 'screen'
  | 'logo'
  | 'inside';

/**
 * Frees the geometry and textures under an object. Anything marked with
 * `userData.shared` is left alone. Materials are let go without `dispose`,
 * which would throw their compiled shaders away and make the next change stutter.
 */
export function dispose(root: Object3D) {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    if (!o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [o.material].flat() as Material[]) {
      if (m.userData.shared) continue;
      for (const v of Object.values(m)) if (v instanceof Texture && !v.userData.shared) v.dispose();
    }
  });
}

/** One part of the phone, rebuilt only when what it is made from changes. */
interface Section {
  key: string;
  object: Object3D;
}

const MM = 0.1;
/** Millimetres the cover glass moves forward when the phone is fully apart. */
const PANE_AWAY = 30;

/** The band round the edge. Cut edges are polished, whatever the rest is like. */
function buildFrame({ frame }: PhoneDesign, shape: BodyShape): Mesh {
  const { width, height, radius } = shape;
  // Closed on the inside too, for when the phone is apart. `showWall` hides that last strip.
  const profile = [...shape.frame, shape.frame[0]!];
  const g = grainRound(solid({ width, height, radius, profile }), width, height, radius);
  const material = pick(catalog.frames, frame.material);
  const main = materialFor(material, frame.finish, frame.colour);
  const stretch = g.getIndex()!.count / (profile.length - 1);
  g.userData.outside = stretch * (profile.length - 2);
  if (!shape.cuts.length) return new Mesh(g, main);
  for (let i = 0; i < profile.length - 1; i++)
    g.addGroup(i * stretch, stretch, shape.cuts.includes(i) ? 1 : 0);
  return new Mesh(g, [main, materialFor(material, 'polished', frame.colour)]);
}

/**
 * The inner wall touches the front and the back. Seen edge on, it would flicker
 * through them, so it is only drawn when the inside can be seen.
 */
function showWall({ geometry }: Mesh, on: boolean) {
  geometry.setDrawRange(0, on ? Infinity : geometry.userData.outside);
}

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
  /** Screen and front keys, moving forwards as one when the phone comes apart. */
  private front = new Group();
  /** Back, camera and logo, seen from behind. */
  private rear = new Group();
  private spare = new Group();
  private sections = new Map<string, Section>();
  private inside: Inside | null = null;
  private design!: PhoneDesign;
  private company: Company | null = null;
  private shape!: BodyShape;
  private lit = true;
  private goal = 0;
  private at = 0;
  private speed = 0;
  private gone = false;

  constructor(design: PhoneDesign, company: Company | null = null) {
    this.group.scale.setScalar(MM);
    this.rear.rotation.y = Math.PI;
    this.group.add(this.front, this.rear);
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
    const gap = this.goal - this.at;
    if (Math.abs(gap) < 0.0005 && Math.abs(this.speed) < 0.001) {
      if (gap === 0) return false;
      this.at = this.goal;
      this.speed = 0;
    } else {
      // A damped spring: starts gently and never overshoots.
      this.speed += (gap * 46 - this.speed * 13.6) * dt;
      this.at += this.speed * dt;
    }
    this.spread();
    return this.at !== this.goal;
  }

  dispose() {
    this.gone = true;
    for (const name of this.sections.keys()) this.drop(name);
  }

  private redraw() {
    this.group.userData.redraw?.();
  }

  private build() {
    const { design, shape, company, lit } = this;
    const { body, display, frame, front, details, brand, inside, year } = design;
    const outer = [body, display.curve];
    const size = { width: shape.width, height: shape.height, radius: shape.radius };

    this.section('frame', this.group, [outer, frame], () => buildFrame(design, shape));
    this.section('glass', this.front, [outer, front.colour], () => {
      const g = dome(solid({ ...size, profile: shape.glass, capFront: true, capBack: true }));
      const glass = new Mesh(g, surface('glass', 'gloss', front.colour));
      // A hair lower, so its curved edge never cuts through the coarser screen on top.
      glass.position.z = -0.05;
      return glass;
    });
    // How bright and how smooth it is changes no shape, and is dragged along a dial.
    const { brightness: _nits, refresh: _hertz, ...screen } = display;
    this.section('screen', this.front, [outer, screen, front, inside.unlock, year, lit], () =>
      buildScreen(design, shape, lit),
    );
    if (lit) lightScreen(this.sections.get('screen')!.object, design);
    // The layouts say where everything is, so a larger battery or a sharper screen builds nothing.
    const places = [edgeLayout(design), frontLayout(design), display.cutout];
    this.section('details', this.group, [outer, places, front, frame, details, inside.unlock], () =>
      buildDetails(design, shape),
    );
    this.section('panel', this.rear, [outer], () => new Mesh(backPanel(shape)));
    this.buildCamera();
    const outline = [body.width, body.height, body.radius, flatFrom(shape)];
    const brandKey = [outline, brand, taken(design), isLight(design), company, fontReady()];
    this.section('brand', this.rear, brandKey, () => buildBrand(design, shape, company));
    this.sections.get('brand')!.object.position.z = shape.half;
    this.paint();
    this.buildInside();
    this.spread();
  }

  /** The inside is only made while it can be seen. */
  private buildInside() {
    const { design, shape } = this;
    const open = this.goal > 0 || this.at > 0;
    if (!open) this.drop('pane');
    if (!open && !isClear(design)) {
      this.drop('inside');
      this.inside = null;
      return;
    }
    const { body, camera, details, frame, front, inside, name, year } = design;
    // What the screen shows, and how, is not seen from in here.
    const {
      brightness: _nits,
      refresh: _hertz,
      resolution: _dots,
      wallpaper: _picture,
      wallpaperColour: _tint,
      ...display
    } = design.display;
    this.section(
      'inside',
      this.group,
      [body, display, camera, details, frame, front, inside, name, year, fontReady()],
      () => {
        this.inside = buildInside(design, shape);
        return this.inside.group;
      },
    );
    if (!open) return;
    this.section('pane', this.group, [body, display.curve], () => {
      const { width, height, radius } = shape;
      const m = surface('glass', 'gloss', '#e9f4f2');
      m.setValues({ transparent: true, opacity: 0.26, depthWrite: false });
      const pane = new Mesh(
        solid({ width, height, radius, profile: shape.glass, capFront: true }),
        m,
      );
      pane.renderOrder = 2;
      return pane;
    });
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
    this.section('camera', this.rear, [place, camera, skin, reader], () => {
      const cameras = buildCameras(design, shape);
      cameras.userData.half = shape.half;
      return cameras;
    });
    const { object } = this.sections.get('camera')!;
    object.position.z = shape.half - object.userData.half;
  }

  /** The back has its own step, so a new shape does not redraw the pattern. */
  private paint() {
    const { body, back } = this.design;
    const panel = this.sections.get('panel')!.object as Mesh;
    // Kept on a mesh of its own that is never drawn.
    this.section(
      'skin',
      this.spare,
      [body.width, body.height, back],
      () => new Mesh(undefined, backMaterial(this.design)),
    );
    panel.material = (this.sections.get('skin')!.object as Mesh).material;
  }

  private section(name: string, parent: Group, from: unknown[], make: () => Object3D) {
    const key = JSON.stringify(from);
    if (this.sections.get(name)?.key === key) return;
    this.drop(name);
    const object = make();
    parent.add(object);
    this.sections.set(name, { key, object });
  }

  private drop(name: string) {
    const old = this.sections.get(name);
    if (!old) return;
    old.object.removeFromParent();
    dispose(old.object);
    this.sections.delete(name);
  }

  /** Moves the layers to where they belong for the current amount of `apart`. */
  private spread() {
    const t = this.at;
    // The back leaves first and goes furthest, so it always stays clear of the inside.
    this.rear.position.z = -this.depth() * Math.pow(t, 0.9);
    this.front.position.z = 17 * Math.pow(t, 1.2);
    const keys = this.sections.get('details')?.object.getObjectByName('front');
    if (keys) keys.position.z = this.front.position.z;
    const pane = this.sections.get('pane')?.object;
    if (pane) {
      pane.position.z = PANE_AWAY * t;
      pane.visible = t > 0;
    }
    // Light falls between the layers once they are apart.
    this.group.userData.wallShadow = 1 - 0.6 * t;
    const seen = t > 0 || isClear(this.design);
    const frame = this.sections.get('frame')?.object;
    if (frame) showWall(frame as Mesh, seen);
    if (this.inside) {
      this.inside.setApart(t);
      this.inside.group.visible = seen;
    }
  }

  /** Where to put the camera to look at a part. */
  viewOf(part: Focus): View {
    const { design, shape } = this;
    const [w, h, t] = [shape.width * MM, shape.height * MM, shape.half * 2 * MM];
    const at = (x: number, y: number, z = 0) => new Vector3(x, y, z);
    // Stand on the side where the camera is, so it is near and its rings catch the light.
    const side = design.camera.place === 'right' ? 1 : -1;
    switch (part) {
      case 'whole':
        return aim(at(0, 0), -0.5, 0.12, w + t + 1, h * 1.07);
      case 'front':
        return aim(at(0, 0), -0.2, 0.06, w + t + 1, h * 1.07);
      case 'screen':
        return aim(at(0, 0), 0, 0, w + 0.8, h * 1.05);
      case 'back':
        return aim(at(0, 0), Math.PI + side * 0.42, 0.1, w + t + 1, h * 1.07);
      case 'profile':
        return this.edgeOn(h / 2 - 2.3, 1);
      case 'camera': {
        const { x, y, width, height } = cameraLayout(design).bounds;
        const turn = 0.52;
        // From the far side of the lenses to the near edge of the phone, so that the
        // phone has an outline and is not a wall of colour from one end to the other.
        const [far, near] = [x * MM * side - (width / 2) * MM, w / 2];
        const wide = (near - far) * Math.cos(turn) + t * Math.sin(turn) + 1;
        return aim(
          at((-side * (far + near)) / 2, y * MM, -t / 2),
          Math.PI + side * turn,
          0.16,
          Math.max(3.6, wide),
          Math.max(3.6, height * MM + 1.6),
        );
      }
      case 'top':
        return aim(at(0, h / 2 - 1, t / 2), -0.34, 0.92, w * 1.16, 5);
      case 'bottom':
        return aim(at(0, 1 - h / 2, t / 2), -0.34, -0.92, w * 1.16, 5);
      case 'keys': {
        const keys = edgeLayout(design).parts.filter(
          (p) => p.kind === 'power' || p.kind.startsWith('volume'),
        );
        const right = keys.find((p) => p.kind === 'power')?.side !== 'left';
        const near = keys.filter((p) => (p.side === 'right') === right).map((p) => p.at);
        const middle = near.length ? (Math.min(...near) + Math.max(...near)) / 2 : 20;
        return this.edgeOn(middle * MM, right ? 1 : -1);
      }
      case 'logo': {
        const { point, width } = this.markSpot();
        return aim(point, Math.PI + side * 0.3, 0.14, width + 2.4, Math.max(4.2, width * 0.9));
      }
      case 'inside': {
        const turn = 1.02;
        const [ahead, behind] = [PANE_AWAY * MM, this.depth() * MM];
        // The far end looks smaller, so the middle of the picture is nearer the back.
        const wide = (ahead + behind) * Math.sin(turn) + w * Math.cos(turn) * 1.3;
        return aim(at(0, 0, (ahead - behind) * 0.56), Math.PI + side * turn, 0.26, wide, h * 1.2);
      }
    }
  }

  /**
   * Along a side of the phone at some height. The front is only a sliver, so the edge is
   * what counts. Turned a little less, the glass would mirror one of the strip lights.
   */
  private edgeOn(y: number, side: 1 | -1): View {
    const turn = 1.42;
    const { width, half } = this.shape;
    const wide = width * MM * Math.cos(turn) + half * 2 * MM * Math.sin(turn);
    const view = aim(new Vector3(0, y, 0), side * turn, 0.24, wide + 1.1, 5.2);
    // The near side looks larger, so the middle of the picture is nearer to it.
    return { ...view, x: view.x + side * 0.3 };
  }

  /** How far the back travels when the phone is apart, in millimetres. */
  private depth() {
    return 18 + Math.max(48, ...(this.inside?.layers ?? []).map((l) => -l.away));
  }

  /** Middle and width of the logo, or of the back when there is none. */
  private markSpot(): { point: Vector3; width: number } {
    const brand = this.sections.get('brand')?.object;
    const box = new Box3();
    brand?.updateWorldMatrix(true, true);
    if (brand?.children.length) box.setFromObject(brand.children[brand.children.length - 1]!);
    if (box.isEmpty()) return { point: new Vector3(), width: this.shape.width * MM * 0.6 };
    const point = box.getCenter(new Vector3());
    return { point, width: Math.max(3, box.max.x - box.min.x) };
  }
}
