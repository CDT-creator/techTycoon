import type { WeakPlace } from '../../../business';
import { bodyBox, edgeLayout, type EdgeKind } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { ease, type Play, type Stage } from './play';

/** Seconds: bubbles come out until it goes dark, it stays down a little longer, and it comes up again. */
const LEAKS = 0.8;
const STAYS = 1.5;
const RISES = 1.3;
/** How high the water stands before anybody has touched the phone, and the metres at which it closes over it. */
const [LOW, UNDER] = [0.24, 0.7];

const OPENINGS: Partial<Record<WeakPlace, EdgeKind>> = {
  port: 'port',
  socket: 'headphone',
  pen: 'stylus',
  card: 'card',
  speaker: 'grille',
};
/** Where water comes in, in millimetres from the middle of the phone. */
function openingOf(design: PhoneDesign, place: WeakPlace): [x: number, y: number] {
  const { width, height } = bodyBox(design);
  const part = edgeLayout(design).parts.find((p) => p.kind === OPENINGS[place]);
  if (!part) return [width / 2, height * 0.18];
  const { side, at } = part;
  if (side === 'left' || side === 'right') return [(side === 'left' ? -width : width) / 2, at];
  return [at, (side === 'bottom' ? -height : height) / 2];
}

/** A phone goes down into the tank, and stays there while the clock runs fast. */
export function waterPlay({ design, model, holder, air, beat }: Stage): Play {
  const h = design.body.height / 10;
  let [went, splashed] = [false, false];
  let sway = 0;
  let bubbled = 0;
  /** How far it is under, 0 to 1. A finger may be quicker than water. */
  let down = 0;
  const float = (dt: number) => {
    sway += dt;
    holder.position.y = h * 0.3 * (1 - down) + Math.sin(sway * 1.1) * 0.12 * down;
    holder.rotation.set(
      -0.1 + Math.sin(sway * 0.8) * 0.05 * down,
      -0.42 + Math.sin(sway * 0.6) * 0.16 * down,
      0.1 + Math.sin(sway * 0.9) * 0.06 * down,
    );
    air.water = LOW + (1 - LOW) * down;
  };
  const sink = (metres: number, dt: number) => {
    const goal = Math.min(1, metres / UNDER);
    down = dt ? down + (goal - down) * (1 - Math.exp(-dt * 7)) : goal;
    if (goal && !splashed) {
      splashed = true;
      beat('splash');
    }
    air.deep += (Math.min(1, metres / 10) - air.deep) * (dt ? 1 - Math.exp(-dt * 5) : 1);
    float(dt);
  };
  const dies = () => {
    if (went) return;
    went = true;
    model.screenOn = false;
    beat('gone');
  };
  return {
    view: { yaw: 0, pitch: 0.05, distance: h * 3.5, x: 0, y: 0, aspect: 0.62 },
    rest() {
      went = splashed = false;
      bubbled = sway = down = 0;
      model.screenOn = true;
      Object.assign(air, { deep: 0, leak: null });
      float(0);
    },
    follow(setting, _result, dt) {
      if (setting.test === 'water') sink(setting.metres, dt);
    },
    end(t, dt, setting, result) {
      if (setting.test !== 'water') return true;
      const stays = result.held ? 0 : STAYS;
      if (t < stays) {
        sink(setting.metres, dt);
        const [x, y] = openingOf(design, result.place);
        const turn = holder.rotation.y;
        air.leak = [
          (x / 10) * Math.cos(turn),
          y / 10 + holder.position.y,
          (x / 10) * -Math.sin(turn),
        ];
        if (t >= bubbled) {
          bubbled = t + 0.6;
          beat('bubbles');
        }
        if (t > LEAKS) dies();
        return false;
      }
      if (!result.held) dies();
      air.leak = null;
      down = 1 - ease(t - stays, 0, RISES);
      float(dt);
      return t - stays > RISES + 0.3;
    },
  };
}
