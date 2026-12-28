import { Group, type Object3D } from 'three';
import { calmMotion } from '../../app/motion';
import { touch } from '../../app/touch';
import { measure } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { fontReady } from '../logo';
import { buildInside, type Inside } from './inside';
import type { BodyShape } from './shape';
import { dispose } from './sections';
import { isBehind, light, type Spot } from './spotlight';

/**
 * Milliseconds without a change before the inside is built again. It takes far too long for
 * every step of a dial, so until the dial is let go the old one is only stretched.
 */
const REST = 220;

/** What the inside is made from. What the screen shows, and how, is not seen from in here. */
function madeFrom(design: PhoneDesign) {
  const { body, camera, details, frame, front, inside, name, year } = design;
  const {
    brightness: _nits,
    refresh: _hertz,
    resolution: _dots,
    wallpaper: _picture,
    wallpaperColour: _tint,
    ...display
  } = design.display;
  return JSON.stringify([
    [body, display, camera, details, frame, front, inside, name, year],
    fontReady(),
  ]);
}

/** The inside of the phone while it can be seen, and the light on one part of it. */
export class Interior {
  readonly group = new Group();
  private inside: Inside | null = null;
  /** What it is made from, or will be once the last change has come to rest. */
  private wanted = '';
  private design!: PhoneDesign;
  private shape!: BodyShape;
  private waiting = 0;
  /** The touch that made the last change, and how many it has made. */
  private mover = { began: 0, changes: 0 };
  private spot: Spot | null = null;
  private marks = new Group();
  /** How far the board is turned over, and how far it should be. */
  private turned = 0;
  private apart = 0;

  /** `rebuilt` is called when it has caught up with a change on its own. */
  constructor(private rebuilt: () => void) {}

  get lit() {
    return this.inside?.lit ?? null;
  }
  /** What has the light, if anything has: the mark on a part, or the fan where there is one. */
  get mark(): Object3D | null {
    const fan = this.spot === 'cooling' ? this.inside?.lit.layers.fan : null;
    return fan ?? this.marks.children.at(-1) ?? null;
  }
  /** The furthest any layer travels towards the back, in millimetres. */
  get reach() {
    return Math.max(0, ...(this.inside?.layers ?? []).map((l) => -l.away));
  }

  update(design: PhoneDesign, shape: BodyShape) {
    this.design = design;
    this.shape = shape;
    const old = this.wanted;
    this.wanted = madeFrom(design);
    if (!this.inside) this.build();
    else if (this.wanted !== old) {
      if (this.mover.began !== touch.began) this.mover = { began: touch.began, changes: 0 };
      this.mover.changes++;
      this.inside.stretch(design, shape);
      this.buildSoon();
    }
    this.shine();
  }

  /** Turns the light on one part, or off. */
  show(spot: Spot | null) {
    if (spot === this.spot) return;
    this.spot = spot;
    this.shine();
  }

  setApart(t: number) {
    this.apart = t;
    this.inside?.setApart(t);
    // A closed phone has its board the right way round again.
    if (t === 0) this.turned = 0;
    this.inside?.turnBoard(this.turned);
  }

  /** Turns the board over if need be. True while it is still moving. */
  tick(dt: number): boolean {
    if (!this.inside) return false;
    const goal = this.over();
    const gap = goal - this.turned;
    if (!gap) return false;
    const there = calmMotion() || Math.abs(gap) < 0.002;
    this.turned = there ? goal : this.turned + gap * (1 - Math.exp(-dt * 7));
    this.inside.turnBoard(this.turned);
    return true;
  }

  drop() {
    clearTimeout(this.waiting);
    this.waiting = 0;
    this.marks.removeFromParent();
    if (this.inside) {
      this.inside.group.removeFromParent();
      dispose(this.inside.group);
    }
    this.inside = null;
  }

  private buildSoon() {
    clearTimeout(this.waiting);
    this.waiting = window.setTimeout(() => {
      // A finger that has changed it more than once is on a dial. One that rests on a card
      // makes a single change, and is there to see it.
      if (touch.ended === Infinity && this.mover.changes > 1) return this.buildSoon();
      this.build();
      this.rebuilt();
    }, REST);
  }

  private build() {
    this.drop();
    this.inside = buildInside(this.design, this.shape);
    this.group.add(this.inside.group);
    // Built while the old one was on show: nothing moves.
    this.setApart(this.apart);
    this.shine();
  }

  private over = () => (this.inside && isBehind(this.inside.lit, this.spot) ? 1 : 0);

  private shine() {
    if (!this.inside) return;
    const warmth = this.spot ? measure(this.design).heat.skin : 0;
    light(this.inside.lit, this.marks, this.spot, warmth);
    // Seen through, a board that floats would be a smear beside the phone.
    this.inside.layBoard(this.spot === 'cooling');
  }
}
