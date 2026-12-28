import type { WeakPlace } from '../../../business';
import { bodyBox, edgeLayout, type EdgeKind } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { ease, type Play, type Stage } from './play';

/** Seconds: it sinks, the minutes go by, and it comes up again. */
const SINKS = 1.7;
const STAYS = 3.4;
const RISES = 1.3;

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
  let went = false;
  let sway = 0;
  let bubbled = 0;
  const float = (dt: number, down: number) => {
    sway += dt;
    holder.position.y = h * 0.16 * (1 - down) + Math.sin(sway * 1.1) * 0.12 * down;
    holder.rotation.set(
      -0.1 + Math.sin(sway * 0.8) * 0.05 * down,
      -0.42 + Math.sin(sway * 0.6) * 0.16 * down,
      0.1 + Math.sin(sway * 0.9) * 0.06 * down,
    );
  };
  return {
    view: { yaw: 0, pitch: 0.05, distance: h * 3.5, x: 0, y: 0, aspect: 0.62 },
    rest(setting) {
      if (setting.test !== 'water') return;
      went = false;
      bubbled = 0;
      model.screenOn = true;
      Object.assign(air, { water: 0, deep: Math.min(1, setting.metres / 10), leak: null });
      sway = 0;
      float(0, 0);
    },
    run(t, dt, setting, result) {
      if (setting.test !== 'water') return true;
      if (t < SINKS) {
        if (!bubbled) {
          bubbled = 1;
          beat('splash');
        }
        const down = ease(t, 0, SINKS);
        air.water = down;
        float(dt, down);
        return false;
      }
      const under = t - SINKS;
      if (under < STAYS) {
        float(dt, 1);
        // It comes in at the very minute at which this phone gives way.
        const minute = (under / STAYS) * setting.minutes;
        if (!result.held && minute >= result.limit) {
          const [x, y] = openingOf(design, result.place);
          const turn = holder.rotation.y;
          air.leak = [
            (x / 10) * Math.cos(turn),
            y / 10 + holder.position.y,
            (x / 10) * -Math.sin(turn),
          ];
          const since = minute - result.limit;
          if (under - bubbled > 0.6 || bubbled === 1) {
            bubbled = under;
            beat('bubbles');
          }
          if (!went && since > setting.minutes * 0.18) {
            went = true;
            model.screenOn = false;
            beat('gone');
          }
        }
        return false;
      }
      if (!result.held && !went) {
        went = true;
        model.screenOn = false;
        beat('gone');
      }
      const up = ease(under - STAYS, 0, RISES);
      air.water = 1 - up;
      air.leak = null;
      float(dt, 1 - up);
      return under - STAYS > RISES + 0.3;
    },
  };
}
/** The minutes that have gone by, for the clock on the wall. */
export const minutesAt = (t: number, minutes: number) =>
  Math.min(1, Math.max(0, (t - SINKS) / STAYS)) * minutes;
