import { ease, type Play, type Stage } from './play';
import { block, part, rod, shadow } from './props';

/** Seconds until the chamber is as hot or as cold as it was asked to be, and how long it stays so. */
const [GOES, STAYS, BACK] = [2.2, 1.6, 1];
/** What a room has, in degrees. */
export const ROOM = 20;

/** A phone stands in the chamber while the air round it changes. */
export function climatePlay({ design, model, holder, props, air, beat }: Stage): Play {
  const h = design.body.height / 10;
  const w = design.body.width / 10;
  const floor = -h / 2 - 0.35;
  const dark = shadow();
  dark.position.y = floor + 0.02;
  dark.scale.set(w * 1.6, w * 1.1, 1);
  props.add(part(rod(w * 0.9, 0.5, w * 0.95), 'dark', 0, floor - 0.25, 0), dark);
  props.add(part(block(w * 0.7, 0.36, 1.6), 'steel', 0, floor + 0.17, 0));
  holder.rotation.y = -0.36;
  let went = false;
  let told = false;
  return {
    view: { yaw: 0, pitch: 0.07, distance: h * 3.3, x: 0, y: -0.2, aspect: 0.7 },
    rest() {
      went = told = false;
      model.screenOn = true;
      Object.assign(air, { cold: 0, hot: 0 });
    },
    run(t, _dt, setting, result) {
      if (setting.test !== 'climate') return true;
      /** How far it got, and where it is now that the door may be open again. */
      const reached = ease(t, 0, GOES);
      const there = reached - ease(t - GOES - STAYS, 0, BACK) * 0.75;
      const degrees = setting.degrees - ROOM;
      air.cold = degrees < 0 ? there * Math.min(1, -degrees / 55) : 0;
      air.hot = degrees > 0 ? there * Math.min(1, degrees / 60) : 0;
      if (!told && t > 0.3) {
        told = true;
        beat(degrees < 0 ? 'chill' : 'creak');
      }
      // It gives up at the very degree that is too much for it.
      if (!went && !result.held && reached * Math.abs(degrees) >= result.limit) {
        went = true;
        if (result.place === 'glue') model.apart = 0.05;
        else model.screenOn = false;
        beat(result.place === 'glue' ? 'snap' : 'gone');
      }
      return t > GOES + STAYS + BACK + 0.2;
    },
  };
}
export const degreesNow = (t: number, degrees: number) =>
  ROOM + (degrees - ROOM) * (t < GOES ? ease(t, 0, GOES) : 1);
