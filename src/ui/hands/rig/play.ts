import { Group, type Mesh } from 'three';
import type { RigResult, RigSetting } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import type { PhoneModel } from '../../../three/phone/model';
import type { View } from '../../../three/studio';
import { free } from './props';

/** What lies in the air round the phone, painted over the 3D view: water, frost and heat. */
export interface Air {
  /** 0 is dry, 1 is under water, and how deep it is, 0 to 1. */
  water: number;
  deep: number;
  /** Where bubbles come out of the phone, in centimetres of the scene. Null while it is tight. */
  leak: [x: number, y: number, z: number] | null;
  cold: number;
  hot: number;
}
export const stillAir = (): Air => ({ water: 0, deep: 0, leak: null, cold: 0, hot: 0 });

/** Something to hear, or the moment in which it gave way. */
export type Beat =
  'thud' | 'crack' | 'splash' | 'bubbles' | 'creak' | 'snap' | 'click' | 'chill' | 'gone';

/** What one test needs of the scene. */
export interface Stage {
  design: PhoneDesign;
  model: PhoneModel;
  /** Holds the phone, and is moved instead of it. */
  holder: Group;
  /** Holds everything else. */
  props: Group;
  air: Air;
  /** Leaves a mark on the phone for good. */
  leave(mark: Mesh): void;
  beat(what: Beat): void;
  /** Turns the camera to something, such as what is left of the phone. */
  look(view: Partial<View>): void;
}
/** One test in 3D: how it stands before, and what happens when it begins. */
export interface Play {
  view: Partial<View>;
  /** Follows the dial. */
  rest(setting: RigSetting): void;
  /**
   * A moment of the test, `t` seconds after it began. True once it is over. Asked for a moment long after the end,
   * it has to leave everything as the whole film would have.
   */
  run(t: number, dt: number, setting: RigSetting, result: RigResult): boolean;
  /** Something that moves while nothing happens. */
  idle?(dt: number): boolean;
}

/** Seconds by which every test is long over. */
const LONG_AFTER = 60;

/** The rig with a phone on it. It is a subject of the studio, and plays one test after another. */
export class Rig {
  readonly group = new Group();
  readonly air = stillAir();
  onBeat: ((what: Beat) => void) | null = null;
  onOver: (() => void) | null = null;
  onLook: ((view: Partial<View>) => void) | null = null;
  private play: Play;
  /** They belong to no part of the phone, so nobody else would free them. */
  private marks: Mesh[] = [];
  private running: { setting: RigSetting; result: RigResult; t: number } | null = null;

  constructor(
    design: PhoneDesign,
    private model: PhoneModel,
    make: (stage: Stage) => Play,
  ) {
    const [holder, props] = [new Group(), new Group()];
    holder.add(model.group);
    this.group.add(holder, props);
    // There is a room behind it and no wall, and the phone alone asks to be drawn again.
    this.group.userData.wallShadow = 0;
    model.group.userData.redraw = () => this.redraw();
    const leave = (mark: Mesh) => {
      this.marks.push(mark);
      model.group.add(mark);
    };
    this.play = make({
      design,
      leave,
      model,
      holder,
      props,
      air: this.air,
      beat: (what) => this.onBeat?.(what),
      look: (view) => this.onLook?.(view),
    });
  }

  get view() {
    return this.play.view;
  }
  rest(setting: RigSetting) {
    if (this.running) return;
    this.play.rest(setting);
    this.redraw();
  }
  start(setting: RigSetting, result: RigResult) {
    this.running = { setting, result, t: 0 };
    this.redraw();
  }
  tick(dt: number): boolean {
    const inside = this.model.tick(dt);
    const { running } = this;
    if (!running) return (this.play.idle?.(dt) ?? false) || inside;
    running.t += dt;
    if (this.play.run(running.t, dt, running.setting, running.result)) {
      this.running = null;
      this.onOver?.();
    }
    return true;
  }
  /** Straight to what is left of the phone, without the film. */
  finish(setting: RigSetting, result: RigResult) {
    this.play.run(LONG_AFTER, 0, setting, result);
    this.redraw();
  }
  dispose() {
    this.group.children[1]!.children.forEach(free);
    this.marks.forEach(free);
    this.group.clear();
  }
  private redraw() {
    (this.group.userData.redraw as (() => void) | undefined)?.();
  }
}

/** From 0 to 1 between two moments, gently at both ends. */
export function ease(t: number, from: number, to: number) {
  const s = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return s * s * (3 - 2 * s);
}
