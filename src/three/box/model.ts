import {
  Box3,
  Euler,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three';
import type { BoxStyle, Company, PhoneDesign } from '../../design/types';
import { fontReady, loadFont } from '../logo';
import { PhoneModel } from '../phone/model';
import { photographCanvas } from '../photo';
import { fit, type View } from '../studio';
import type { Builder, Carton } from './carton';
import { Gloom, Shadow } from './gloom';
import { Contents } from './items/contents';
import { heavy, settle, smooth, span } from './motion';
import { makeSeal, type Seal } from './seals';
import { type BoxSize, boxSize } from './size';
import { Skin } from './skin';
import { drawer } from './styles/drawer';
import { lid } from './styles/lid';
import { magnetic } from './styles/magnetic';
import { sleeve } from './styles/sleeve';
import { slim } from './styles/slim';
import { tube } from './styles/tube';
import {
  BEAT,
  LENGTH,
  LID_OFF,
  type Pose,
  poseAt,
  STAGES,
  openOf,
  stillAt,
  unboxAt,
  type UnboxStage,
} from './timeline';
import { between, frame, frameBehind, type Shot } from './view';

export { LID_OFF, type UnboxStage } from './timeline';
export type BoxFocus = 'whole' | 'lid' | 'inside' | 'side';

export interface UnboxOptions {
  /** Show a row of stills instead of moving, for people who have motion turned down. */
  calm?: boolean;
  /** Where the camera should be. Called for every frame that moves it. */
  onView?: (view: View) => void;
}

/** An unboxing under way: seconds in, and how many stages have been announced. */
interface Show {
  time: number;
  told: number;
  options: UnboxOptions;
  tell?: (s: UnboxStage) => void;
}

const ANYONE: Company = { founder: '', name: 'Your company', logo: 'monogram', colour: '#17181a' };
/** Seconds from shut to fully open. */
const OPENING = 3.4;
/** Space between the opened box and the first row of contents. */
const APART = 1.2;

const builders: Record<BoxStyle, Builder> = { lid, magnetic, sleeve, drawer, slim, tube };

/**
 * The 3D packaging for a design, with the real phone inside. One unit is a
 * centimetre and the middle of the shut box is the origin.
 *
 * Drawing is done in `tick`, so call it at least once after `update`.
 */
export class BoxModel {
  readonly group = new Group();

  private design: PhoneDesign;
  private company: Company = ANYONE;
  private readonly skin = new Skin();
  /** Holds everything, and slides back as things are laid out in front, to keep the scene centred. */
  private readonly table = new Group();
  private readonly rig = new Group();
  private readonly holder = new Group();
  private readonly phone: PhoneModel;
  private readonly contents = new Contents();
  private readonly shadows = [new Shadow(), new Shadow(), new Shadow()];
  private readonly phoneShadow = new Shadow();
  private carton!: Carton;
  private seal: Seal | null = null;
  private gloom!: Gloom;
  private size!: BoxSize;
  private built = '';
  private pictured = '';
  private phoneLooks = '';

  private goal = 0;
  private at = 0;
  /** After an unboxing the phone comes back to its tray, turning to the front on the way. */
  private hover = 0;
  private turned = 0;
  private show: Show | null = null;
  private now = poseAt(0);
  private placed = false;
  private ticking = false;
  private gone = false;

  constructor(d: PhoneDesign, c?: Company | null) {
    this.design = d;
    this.phone = new PhoneModel(d, c);
    this.phone.screenOn = false;
    this.phone.group.userData.redraw = () => this.redraw();
    this.holder.add(this.phone.group);
    this.table.add(this.rig, this.holder, this.contents.group, this.phoneShadow.mesh);
    this.table.add(...this.shadows.map((s) => s.mesh));
    this.group.add(this.table);
    this.update(d, c);
    if (!fontReady())
      void loadFont().then(() => {
        if (this.gone) return;
        this.update(this.design, this.company);
      });
  }

  /** 0 shut, 1 open with everything laid out. Moves there over a few seconds. */
  get open() {
    return this.goal;
  }
  set open(t: number) {
    this.goal = Math.min(1, Math.max(0, t));
    if (this.show) {
      const left = unboxAt(moment(this.show));
      this.at = openOf(left);
      this.hover = left.rise;
      this.turned = left.turn > Math.PI ? left.turn - Math.PI * 2 : left.turn;
      this.show = null;
    }
    this.redraw();
  }

  update(d: PhoneDesign, c?: Company | null): void {
    // An old picture may stay up while a new one is taken, but not of another phone.
    if (d.id !== this.design.id) {
      this.pictured = '';
      this.skin.setPictures(null, null, '');
    }
    this.design = d;
    this.company = c ?? ANYONE;
    this.size = boxSize(d);
    const { box } = d;
    const looks = looksOf(d) + JSON.stringify(this.company);
    if (looks !== this.phoneLooks) {
      this.phoneLooks = looks;
      this.phone.update(d, c);
    }
    const shape = JSON.stringify([this.size, box.tray, box.seal, box.ribbon]);
    if (shape !== this.built) {
      this.built = shape;
      this.build();
    }
    this.skin.update(d, this.company, this.carton.prints);
    this.takePictures();
    this.placed = false;
    this.redraw();
  }

  tick(dt: number): boolean {
    this.ticking = true;
    const painted = this.skin.paint();
    if (!this.placed) {
      this.seal?.paint(this.design.box, this.company);
      this.layOut();
    }
    const moving = this.show ? this.play(dt) : this.ease(dt);
    this.placed = true;
    const alive = this.phone.tick(dt);
    this.ticking = false;
    return moving || painted || alive;
  }

  /** Opens the box, step by step, over about 12 seconds. */
  playUnboxing(onStage?: (s: UnboxStage) => void, options: UnboxOptions = {}): void {
    this.show = { time: 0, told: 0, options, ...(onStage && { tell: onStage }) };
    this.at = 1;
    this.goal = 1;
    this.placed = false;
    this.redraw();
  }

  /** Skips to the end of the unboxing. Any stages left are still reported, in order. */
  finish(): void {
    if (!this.show || this.show.time >= LENGTH) return;
    this.show.time = LENGTH;
    this.placed = false;
    this.redraw();
  }

  /** Where to put the camera to look at a part, for the current setting of `open`. */
  viewOf(part: BoxFocus): View {
    const { w, h, d } = this.size;
    const { behind, deep } = this.carton;
    const ground = -h / 2;
    const round = this.size.style === 'tube';
    if (this.goal < 0.05 && part !== 'inside') {
      const shut = new Box3(new Vector3(-w / 2, -h / 2, -d / 2), new Vector3(w / 2, h / 2, d / 2));
      if (part === 'lid') return frame(shut, 0.14, 0.05, 1.08);
      // The tube has its small print at the back, the others on the left.
      if (part === 'side') return frame(shut, round ? Math.PI - 0.3 : -1.18, 0.1);
      return frame(shut, round ? 0.16 : 0.46, 0.16);
    }
    const out = this.goal > LID_OFF + 0.05 && this.design.box.contents.length > 0;
    if (out) this.layOut();
    const back = out ? this.slide : 0;
    const space = (x: number, from: [number, number], to: [number, number]) =>
      new Box3(
        new Vector3(-x, ground + from[0], from[1] - back),
        new Vector3(x, ground + to[0], to[1] - back),
      );
    const rear = -h / 2 - deep;
    const { message, casters } = this.carton;
    if (part === 'lid') return frameBehind(this.boundsOf([message]), 0.06, 0.16, 1.1);
    if (part === 'inside') return frame(space(w / 2, [0, -h / 2], [d, h / 2]), 0.2, 0.92, 1.06);
    if (part === 'side') return frame(space(w / 2, [0, -h / 2], [d, h / 2]), 0.95, 0.42);
    if (this.goal < LID_OFF - 0.05)
      return frame(this.boundsOf([...casters, message, this.holder]), 0.24, 0.6, 1.08);
    const near = h / 2 + (out ? APART + this.contents.depth : 0);
    const wide = Math.max(w, out ? this.contents.width : 0) / 2;
    return frame(space(wide, [0, rear], [behind, near]), 0.24, 0.74, 1.04);
  }

  dispose(): void {
    this.gone = true;
    this.demolish();
    this.skin.dispose();
    this.phone.dispose();
    this.contents.dispose();
    for (const s of [...this.shadows, this.phoneShadow]) s.dispose();
  }

  /** The space some parts will take up once the box is as far open as was asked. */
  private boundsOf(parts: Object3D[]): Box3 {
    const { now } = this;
    this.apply({ ...poseAt(this.goal), awake: now.awake });
    const bounds = new Box3();
    for (const part of parts) bounds.union(new Box3().setFromObject(part));
    this.apply(now);
    return bounds;
  }

  private layOut() {
    this.contents.update(this.design, this.company, this.size, this.carton.behind);
  }

  /** How far back the box moves to leave the middle of the whole scene at the origin. */
  private get slide() {
    if (this.contents.depth === 0) return 0;
    return Math.max(0, (APART + this.contents.depth - this.carton.deep) / 2);
  }

  private redraw() {
    if (!this.gone && !this.ticking) this.group.userData.redraw?.();
  }

  /** Moves towards the wanted setting of `open`. Returns true while on the way. */
  private ease(dt: number): boolean {
    const gap = this.goal - this.at;
    const step = dt / OPENING;
    this.at += Math.min(step, Math.max(-step, gap));
    const settled = this.hover === 0;
    this.hover = Math.max(0, this.hover - dt / 0.9);
    if (gap !== 0 || !settled || !this.placed) {
      const turn = this.turned * smooth(this.hover);
      this.apply({ ...poseAt(this.at), rise: this.hover, turn });
    }
    return this.at !== this.goal || this.hover > 0;
  }

  /** One frame of the unboxing. */
  private play(dt: number): boolean {
    const show = this.show!;
    const { calm, onView } = show.options;
    const length = calm ? BEAT * 5 : LENGTH;
    const last = show.time >= length;
    if (last && this.placed && show.told === STAGES.length) return false;
    if (this.placed) show.time = Math.min(length, show.time + dt);
    const time = moment(show);
    this.apply(unboxAt(time));
    if (onView) after(() => onView(between(this.shots(), time)));
    while (show.told < STAGES.length && time >= STAGES[show.told]!.at) {
      const { stage } = STAGES[show.told++]!;
      if (show.tell) after(() => show.tell!(stage));
    }
    return show.time < length;
  }

  private shots(): Shot[] {
    const { w, h, d, phone, style } = this.size;
    const round = style === 'tube';
    const { behind, deep } = this.carton;
    const ground = -h / 2;
    const space = (x: number, low: number, high: number, far: number, near: number) =>
      new Box3(new Vector3(-x, ground + low, far), new Vector3(x, ground + high, near));
    const shut = space(w / 2, 0, h, -d / 2, d / 2);
    const opened = space(w / 2, 0, behind, -h / 2 - deep, h / 2);
    const air = d + 1.6;
    const hero = space(phone.w / 2, air, air + phone.h, -1, 1);
    // A drawer comes out towards the viewer before the view catches up with it.
    const pulled = space(w / 2, 0, d * 1.4, -h * 0.75, h * 0.9);
    const everything = space(
      Math.max(w, this.contents.width) / 2,
      0,
      air + phone.h,
      -this.slide,
      h / 2 + APART + this.contents.depth - this.slide,
    );
    return [
      { at: 0, view: frame(shut, round ? 0.24 : 0.52, 0.12, 1.2) },
      { at: 1.5, view: frame(shut, round ? 0.1 : 0.38, 0.16, 1.04) },
      ...(this.carton.lies
        ? [{ at: 3, view: frame(space(w / 2, 0, d * 1.6, -h / 2, h / 2), 0.3, 0.6, 1.12) }]
        : [
            { at: 2.6, view: frame(shut, 0.16, 0.3, 1.2) },
            // The phone is drawn out upwards, so the view has to follow it.
            { at: 3.8, view: frame(space(w / 2, 0, h * 2.05, -h / 2, h / 4), 0.2, 0.3, 1) },
          ]),
      ...(style === 'drawer' ? [{ at: 3.9, view: frame(pulled, 0.24, 0.7, 1.04) }] : []),
      { at: 5, view: frame(opened, 0.18, 0.7, 1.02) },
      { at: 6.7, view: frame(hero, -0.16, 0.16, 1.24) },
      { at: 8.6, view: frame(hero, 0.14, 0.1, 1.14) },
      { at: 9.6, view: frame(hero, 0.1, 0.1, 1.18) },
      { at: LENGTH, view: frame(everything, 0.14, 0.46, 1) },
    ];
  }

  /** Photographs the player's own phone for the front of the box, if the artwork shows it. */
  private takePictures() {
    const { art } = this.design.box;
    if (art !== 'device' && art !== 'pair') return;
    const key = `${art} ${this.phoneLooks}`;
    if (key === this.pictured) return;
    this.pictured = key;
    void Promise.all([this.picture(0), art === 'pair' ? this.picture(Math.PI) : null])
      .then(([front, back]) => {
        // A newer design may have asked for new pictures since.
        if (this.gone || key !== this.pictured) return;
        this.skin.setPictures(front, back, key);
        this.redraw();
      })
      // Without pictures the box still shows its name and logo.
      .catch(() => undefined);
  }

  private async picture(yaw: number) {
    const { w, h } = this.size.phone;
    const aspect = (w * 1.04) / (h * 1.02);
    const height = 1024;
    const image = await photographCanvas(this.design, this.company, {
      width: Math.round(height * aspect),
      height,
      view: { yaw, pitch: 0, distance: fit(0, h * 1.02), x: 0, y: 0, aspect },
    });
    return { image, aspect };
  }

  private build() {
    if (this.carton) this.demolish();
    const { box } = this.design;
    const { size } = this;
    this.carton = builders[box.style](size, box, this.skin.paper);
    this.seal = makeSeal(size, box, this.carton);
    this.gloom = new Gloom(size.inner.w, size.inner.h);
    this.gloom.mesh.position.z = size.d / 2 - size.board - 0.04;
    if (this.carton.lies) this.carton.group.add(this.gloom.mesh);
    this.rig.add(this.carton.group);
  }

  private demolish() {
    this.rig.clear();
    this.gloom.dispose();
    this.seal?.dispose();
    this.carton.group.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      if (o.material instanceof MeshBasicMaterial) o.material.dispose();
    });
  }

  /** Puts everything where a pose says it is. */
  private apply(pose: Pose) {
    this.now = pose;
    const { carton, size, group, table } = this;
    const { h, d, phone } = size;
    const ground = -h / 2;
    const angle = carton.lies ? pose.table * (Math.PI / 2) : 0;
    this.rig.rotation.x = -angle;
    this.rig.position.y = ground + (h / 2) * Math.cos(angle) + (d / 2) * Math.sin(angle);
    this.seal?.pose(pose.seal);
    carton.pose(pose.open, pose.lift);
    for (const part of carton.hidden) part.visible = pose.open > 0;
    this.gloom.set(carton.lit(pose.open));

    const rest = within(carton.seat, table);
    const t = heavy(pose.rise, 2.6);
    this.holder.position
      .copy(rest.position)
      .lerp(new Vector3(0, ground + d + 1.6 + phone.h / 2, 0), t);
    const upright = new Quaternion().setFromEuler(new Euler(-0.05, pose.turn, 0));
    this.holder.quaternion.copy(rest.turn).slerp(upright, settle(t));
    this.holder.visible = pose.open > 0 || pose.rise > 0;
    if (this.phone.screenOn !== pose.awake) this.phone.screenOn = pose.awake;
    table.position.z = -this.slide * smooth(pose.items);
    this.contents.place(pose.items, within(carton.den, table), ground, h / 2 + APART);

    // On the table, shadows fall under things instead of on the wall behind them.
    group.userData.wallShadow = 1 - pose.table;
    this.group.updateMatrixWorld(true);
    this.shadows.forEach((s, i) => {
      const caster = carton.casters[i];
      if (caster) s.under(caster, ground, pose.table);
      else s.mesh.visible = false;
    });
    this.phoneShadow.under(this.holder, ground + 0.01, span(pose.rise, 0.2, 1));
  }
}

/** The moment of the unboxing on show. */
const moment = ({ time, options }: Show) => (options.calm ? stillAt(time) : time);

/** Runs once the current frame is over: the studio cannot be told to look elsewhere during one. */
const after = (run: () => void) => queueMicrotask(run);

/** Where something is as seen from one of the groups that hold it. */
function within(o: Object3D, root: Object3D): { position: Vector3; turn: Quaternion } {
  const m = new Matrix4();
  for (let p: Object3D | null = o; p && p !== root; p = p.parent) {
    p.updateMatrix();
    m.premultiply(p.matrix);
  }
  const position = new Vector3();
  const turn = new Quaternion();
  m.decompose(position, turn, new Vector3());
  return { position, turn };
}

/** The parts of a design that change how the phone looks, as a key. */
function looksOf(d: PhoneDesign): string {
  const { box: _box, updatedAt: _at, backdrop: _set, tagline: _line, name: _name, ...rest } = d;
  return JSON.stringify(rest);
}
