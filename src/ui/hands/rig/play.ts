import { Group, type Mesh } from 'three';
import type { RigResult, RigSetting } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import type { PhoneModel } from '../../../three/phone/model';
import type { View } from '../../../three/studio';
import { type Hand, partOf, roundedUp, TAKES } from './hand';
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
/** One test in 3D: how it stands before, how it is at any amount, and what comes after. */
export interface Play {
  view: Partial<View>;
  /** Before anything has happened to it. */
  rest(): void;
  /** As it is while so much is being done to it, by a hand or by the machine. */
  follow(setting: RigSetting, result: RigResult, dt: number): void;
  /**
   * What comes of it, `t` seconds after it was let go or gave way. True once that is over. Asked for a moment long
   * after, it has to leave everything as the whole film would have.
   */
  end(t: number, dt: number, setting: RigSetting, result: RigResult): boolean;
}

/** Seconds by which every test is long over. */
const LONG_AFTER = 60;

type Doing =
  | { by: 'hand'; hand: Hand }
  /** On its way to what was dialled, and then on to the end. */
  | { by: 'machine'; setting: RigSetting; result: RigResult; t: number }
  | { by: 'nobody'; setting: RigSetting; result: RigResult; t: number };

/** The rig with a phone on it. It is a subject of the studio, and does one test after another. */
export class Rig {
  readonly group = new Group();
  readonly air = stillAir();
  onBeat: ((what: Beat) => void) | null = null;
  onOver: (() => void) | null = null;
  onLook: ((view: Partial<View>) => void) | null = null;
  /** Told what is being done to it, many times a second. */
  onAmount: ((setting: RigSetting) => void) | null = null;
  /** It has given way in the hand, at this amount. */
  onBroke: ((setting: RigSetting) => void) | null = null;
  private play: Play;
  /** They belong to no part of the phone, so nobody else would free them. */
  private marks: Mesh[] = [];
  private doing: Doing | null = null;

  constructor(
    design: PhoneDesign,
    private model: PhoneModel,
    make: (stage: Stage) => Play,
    /** What an amount would do to this phone. */
    private takes: (setting: RigSetting) => RigResult,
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
    this.play.rest();
  }

  get view() {
    return this.play.view;
  }
  /** Shows an amount that has only been dialled so far. */
  show(setting: RigSetting) {
    if (this.doing) return;
    this.play.rest();
    // Only a height can be seen before anything happens.
    if (setting.test === 'drop') this.play.follow(setting, this.takes(setting), 0);
    this.redraw();
  }
  /** Somebody takes hold of it. */
  grab(hand: Hand) {
    if (this.doing) return;
    this.play.rest();
    this.doing = { by: 'hand', hand };
    this.redraw();
  }
  get isHeld() {
    return this.doing?.by === 'hand';
  }
  /** The hand is gone. Returns what the phone went through, or null when it can be put back as it was. */
  letGo(): RigSetting | null {
    if (this.doing?.by !== 'hand') return null;
    const setting = this.doing.hand.let();
    this.doing = null;
    if (!setting) this.rest();
    return setting;
  }
  rest() {
    this.doing = null;
    this.play.rest();
    this.redraw();
  }
  /** The machine does it, from nothing up to what was dialled. */
  start(setting: RigSetting, result: RigResult) {
    this.doing = { by: 'machine', setting, result, t: 0 };
    this.redraw();
  }
  /** What comes of what a hand has done. */
  after(setting: RigSetting, result: RigResult) {
    this.doing = { by: 'nobody', setting, result, t: 0 };
    this.redraw();
  }
  tick(dt: number): boolean {
    const inside = this.model.tick(dt);
    const { doing } = this;
    if (!doing) return inside;
    if (doing.by === 'hand') {
      const setting = doing.hand.step(dt);
      if (this.isTooMuch(setting, dt)) {
        this.doing = null;
        this.onBroke?.(roundedUp(setting));
      }
      return true;
    }
    doing.t += dt;
    const { setting, result, t } = doing;
    if (doing.by === 'machine') {
      const share = Math.min(1, t / TAKES[setting.test]);
      if (this.isTooMuch(partOf(setting, share), dt) || share === 1) this.after(setting, result);
    } else if (this.play.end(t, dt, setting, result)) {
      this.doing = null;
      this.onOver?.();
    }
    return true;
  }
  /** Does so much to it, and says whether it gives way just then. A height alone breaks nothing. */
  private isTooMuch(setting: RigSetting, dt: number): boolean {
    const now = this.takes(setting);
    this.play.follow(setting, now, dt);
    this.onAmount?.(setting);
    return setting.test !== 'drop' && !now.held;
  }
  /** Straight to what is left of the phone, without the film. */
  finish(setting: RigSetting, result: RigResult) {
    this.play.follow(setting, result, 0);
    this.play.end(LONG_AFTER, 0, setting, result);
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
