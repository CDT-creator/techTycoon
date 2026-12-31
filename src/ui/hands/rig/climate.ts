import { ease, type Play, type Stage } from './play';
import { block, part, rod, shadow } from './props';

/** Seconds that the door stays shut after it has given up, and until the room has its own air again. */
const [STAYS, BACK] = [0.9, 1];
/** What a room has, in degrees. */
const ROOM = 20;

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
  /** Lets the air of so many degrees in, or a share of it. */
  const blow = (degrees: number, share = 1) => {
    const over = degrees - ROOM;
    air.cold = over < 0 ? share * Math.min(1, -over / 55) : 0;
    air.hot = over > 0 ? share * Math.min(1, over / 60) : 0;
  };
  return {
    view: { yaw: 0, pitch: 0.07, distance: h * 3.3, x: 0, y: -0.2, aspect: 0.7 },
    rest() {
      went = told = false;
      model.screenOn = true;
      model.apart = 0;
      blow(ROOM);
    },
    follow(setting) {
      if (setting.test !== 'climate') return;
      blow(setting.degrees);
      if (told || Math.abs(setting.degrees - ROOM) < 6) return;
      told = true;
      beat(setting.degrees < ROOM ? 'chill' : 'creak');
    },
    end(t, _dt, setting, result) {
      if (setting.test !== 'climate') return true;
      if (!went && !result.held) {
        went = true;
        if (result.place === 'glue') model.apart = 0.05;
        else model.screenOn = false;
        beat(result.place === 'glue' ? 'snap' : 'gone');
      }
      const stays = result.held ? 0.3 : STAYS;
      blow(setting.degrees, 1 - ease(t - stays, 0, BACK) * 0.8);
      return t > stays + BACK + 0.2;
    },
  };
}
