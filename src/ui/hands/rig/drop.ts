import { Euler, Quaternion, Vector3 } from 'three';
import type { RigResult, Side, WeakPlace } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../../design/worked';
import { type Play, type Stage } from './play';
import { mark, part, block, rod, shadow, slab } from './props';

/** How it hangs in the claw for each side, so that this side meets the stone first. */
const POSES: Record<Side, [x: number, y: number, z: number]> = {
  corner: [0.12, -0.3, 0.62],
  edge: [0.08, -0.4, 0],
  face: [1.32, 0, 0.34],
  back: [-1.32, 0, 0.34],
};
/** Seconds: a throw on its way up, a moment of nothing, a fall of one metre, and until it lies flat. */
const FLIES = 0.3;
const WAITS = 0.12;
const FALLS = 0.55;
const TOPPLES = 1;
/** The highest it is lifted, in metres, and how far up that is here, in lengths of the phone. */
const [HIGHEST, UP] = [3, 1.7];
/** How far it lies turned on the stone, in radians, so that its length runs across the picture. */
const ACROSS = 1.05;

/** Flat on the stone, with its screen up or its back. */
const lying = (screenUp: boolean) =>
  new Quaternion()
    .setFromAxisAngle(new Vector3(0, 1, 0), ACROSS)
    .multiply(
      new Quaternion().setFromEuler(new Euler(screenUp ? -Math.PI / 2 : Math.PI / 2, 0, 0)),
    );
/** How far it has toppled, 0 to 1: faster and faster, and then it claps on the stone twice. */
const toppled = (t: number) =>
  t < TOPPLES
    ? (t / TOPPLES) ** 2.4
    : 1 - Math.abs(Math.sin((t - TOPPLES) * 9)) * 0.05 * Math.exp((TOPPLES - t) * 7);

/** Glass and pottery crack. Everything else gets white marks. */
const cracks = (place: WeakPlace, design: PhoneDesign) =>
  place === 'glass' ||
  (place === 'back' && ['glass', 'ceramic'].includes(factsOf(design).back.look))
    ? 'cracks'
    : 'marks';

/** A phone falls onto stone. The last of it is seen slowed down. */
export function dropPlay({ design, model, holder, props, leave, beat, look }: Stage): Play {
  const { width, height, thickness } = design.body;
  const [w, h] = [width / 10, height / 10];
  const floor = -h * 0.62;
  const stone = slab(h * 1.7, h * 1.1);
  stone.position.y = floor;
  const dark = shadow();
  dark.position.y = floor + 0.02;
  const claw = part(rod(0.34, 6), 'steel', 0, 0, 0);
  const jaw = part(block(w * 0.7, 0.5, thickness / 10 + 1), 'dark');
  props.add(stone, dark, claw, jaw);
  // A pole with a mark for every half metre, so that a height is one.
  const metre = (h * UP) / HIGHEST;
  const pole = -h * 0.72;
  props.add(part(block(0.14, h * UP + 0.4, 0.14), 'steel', pole, floor + (h * UP) / 2, -h * 0.3));
  for (let i = 0; i <= HIGHEST * 2; i++) {
    const wide = i % 2 ? 0.6 : 1.3;
    props.add(
      part(block(wide, 0.1, 0.16), 'brass', pole + wide / 2, floor + (i * metre) / 2, -h * 0.3),
    );
  }

  let side: Side = 'corner';
  /** Metres at which it is held. */
  let held = 0;
  let [hit, seen] = [false, false];
  const pose = new Quaternion();
  /**
   * What broke ends up on top, because a phone that was hit there bounces off that side. One that held falls the way
   * it leans: only dropped on its back does it stay on its back.
   */
  const liesScreenUp = ({ held, place }: RigResult) => (held ? side === 'back' : place !== 'back');
  /** The lowest point of the phone below its middle, as it is turned. */
  const under = (q: Quaternion) => {
    let low = 0;
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        for (const z of [-1, 1]) {
          const [a, b, c] = [(x * w) / 2, (y * h) / 2, (z * thickness) / 20];
          // Only the height of the turned corner is needed.
          const { x: qx, y: qy, z: qz, w: qw } = q;
          low = Math.min(
            low,
            2 * (qx * qy + qw * qz) * a +
              (1 - 2 * (qx * qx + qz * qz)) * b +
              2 * (qy * qz - qw * qx) * c,
          );
        }
    return -low;
  };
  const hang = (up: number) => {
    holder.quaternion.copy(pose);
    holder.position.set(0, up, 0);
    const top = up + under(pose);
    claw.position.y = top + 3.2;
    jaw.position.y = top;
    const near = Math.max(0, 1 - (up - floor) / (h * UP));
    dark.scale.set(h * (1.1 - near * 0.25), h * (0.9 - near * 0.25), 1);
    dark.rotation.z = 0;
    dark.material.opacity = 0.25 + near * 0.6;
  };
  /** After the first knock: one small jump, and it topples until it lies there. */
  const settle = (t: number, screenUp: boolean) => {
    const over = toppled(t);
    const jump = Math.max(0, Math.sin((t * Math.PI) / 0.5)) * h * 0.12 * (t < 0.5 ? 1 : 0);
    holder.quaternion.copy(pose).slerp(lying(screenUp), over);
    holder.position.y = floor + under(holder.quaternion) + jump;
    // The shadow draws in under it as it comes to lie on it.
    dark.scale.set(h * 0.85 + (w * 1.45 - h * 0.85) * over, h * (0.65 + 0.6 * over), 1);
    dark.rotation.z = ACROSS * over;
    dark.material.opacity = 0.85;
  };
  /** Its middle, when its lowest point is so many metres above the stone. */
  const heightOf = (metres: number) => floor + under(pose) + metres * metre;
  const view = { yaw: -0.22, pitch: 0.16, distance: h * 3.7, x: 0, y: -h * 0.08, aspect: 0.72 };
  /** The higher it is, the further back one has to stand to see the stone as well. */
  const watch = (metres: number) =>
    look({ ...view, distance: h * (3.7 + metres * 0.72), y: h * (metres * 0.27 - 0.08) });
  const turnTo = (to: Side) => {
    side = to;
    pose.setFromEuler(new Euler(...POSES[side]));
  };
  turnTo(side);

  return {
    view,
    rest() {
      hit = seen = false;
      held = 0;
      claw.visible = jaw.visible = true;
      hang(heightOf(0));
    },
    follow(setting) {
      if (setting.test !== 'drop') return;
      turnTo(setting.side);
      held = setting.metres;
      hang(heightOf(held));
      watch(held);
    },
    end(t, _dt, setting, result) {
      if (setting.test !== 'drop') return true;
      claw.visible = jaw.visible = false;
      const { metres } = setting;
      const thrown = metres > held + 0.05 ? FLIES : 0;
      if (t < thrown + WAITS) {
        // Whoever throws it up sees it slow down before it turns.
        const up = thrown ? 1 - (1 - Math.min(1, t / thrown)) ** 2 : 1;
        hang(heightOf(held + (metres - held) * up));
        return false;
      }
      const takes = FALLS * Math.sqrt(metres);
      const fall = t - thrown - WAITS;
      if (fall < takes) {
        hang(heightOf(metres * (1 - (fall / takes) ** 2)));
        return false;
      }
      if (!hit) {
        hit = true;
        beat(result.held ? 'thud' : 'crack');
        if (!result.held) damage();
      }
      const after = fall - takes;
      settle(after, liesScreenUp(result));
      // It lies flat, so what the fall has done to it is only to be seen from above.
      if (!seen && after > TOPPLES * 0.6) {
        seen = true;
        look({ ...view, pitch: 0.88, distance: h * 3.5, y: floor + h * 0.05, aspect: 1.25 });
      }
      return after > 1.9;

      function damage() {
        const { place, strain } = result;
        const corner = { x: -w * 4.6, y: -h * 4.7, strain };
        const at = {
          corner,
          edge: { ...corner, x: 0 },
          face: { x: w, y: h * 1.6, strain },
          back: { x: -w, y: h, strain },
        }[side];
        const face = place === 'back' ? 'back' : 'front';
        leave(mark(design, face, cracks(place, design), at));
        if (place === 'glass' && strain > 1.45) model.screenOn = false;
      }
    },
  };
}
