import { edgeLayout, frontLayout } from '../../../design/layout';
import { ease, type Play, type Stage } from './play';
import { block, part, rod } from './props';

/** Seconds in which all of the times go by, and how often a second the finger is seen to press. */
const RUNS = 4;
const [PLUGS, PRESSES] = [5.2, 9];

/** A plug goes in and out, and a finger of rubber presses whatever there is to press. */
export function wearPlay({ design, model, holder, props, beat }: Stage): Play {
  const { width, height, thickness } = design.body;
  const [w, h, t2] = [width / 10, height / 10, thickness / 20];
  const port = edgeLayout(design).parts.find((p) => p.kind === 'port');
  const { keys } = frontLayout(design);
  const key = keys.find((k) => ['home', 'pill', 'ball', 'arrows'].includes(k.kind)) ?? keys[1];
  holder.rotation.set(0.42, -0.5, 0);
  // The tools lean with the phone, so they are held by the same hand.
  props.rotation.copy(holder.rotation);

  const plug = part(block((port?.length ?? 9) / 10, 0.9, (port?.width ?? 3) / 10), 'brass');
  const grip = part(
    block((port?.length ?? 9) / 10 + 0.5, 1.8, (port?.width ?? 3) / 10 + 0.5),
    'dark',
  );
  const cord = part(rod(0.2, 6), 'dark');
  const tip = part(rod(0.42, 1.1, 0.34), 'rubber');
  const arm = part(rod(0.3, 5), 'steel');
  props.add(tip, arm);
  if (port) props.add(plug, grip, cord);
  const [px, end] = [(port?.at ?? 0) / 10, -h / 2];
  const [kx, ky] = key ? [key.x / 10, key.y / 10] : [w * 0.2, -h * 0.28];
  for (const it of [tip, arm]) it.rotation.x = Math.PI / 2;

  const place = (out: number, up: number, lean = 0) => {
    plug.position.set(px, end - 0.1 - out, 0);
    grip.position.set(px, end - 1.35 - out, 0);
    cord.position.set(px, end - 5.1 - out, 0);
    for (const it of [plug, grip, cord]) it.rotation.z = lean;
    tip.position.set(kx, ky, t2 + 0.62 + up);
    arm.position.set(kx, ky, t2 + 3.6 + up);
  };
  place(1.2, 0.6);
  let went = 0;
  let last = 0;
  return {
    view: { yaw: 0, pitch: 0, distance: h * 2.7, x: 0, y: -h * 0.3, aspect: 0.8 },
    rest() {
      went = last = 0;
      model.screenOn = true;
      place(1.2, 0.6);
    },
    run(t, _dt, setting, result) {
      if (setting.test !== 'wear') return true;
      const share = Math.min(1, t / RUNS);
      if (!went && !result.held && share * setting.thousands >= result.limit) {
        went = Math.max(0.01, (result.limit / setting.thousands) * RUNS);
        beat('snap');
      }
      const still = result.place === 'port' ? went : 0;
      const stuck = result.place === 'keys' || result.place === 'cover' ? went : 0;
      const out = (1 - Math.cos(t * PLUGS * Math.PI * 2)) * 0.62;
      const up = (1 - Math.cos(t * PRESSES * Math.PI * 2)) * 0.34;
      // A worn plug no longer holds, and hangs from its hole. A worn key stays down.
      const fallen = still ? ease(t - still, 0, 0.5) : 0;
      if (t < RUNS + 0.1 || went)
        place(still ? 0.3 + fallen * 1.5 : out, stuck ? -0.1 : up, fallen * 0.32);
      const beatNow = Math.floor(t * PLUGS);
      if (beatNow !== last && t < RUNS && !still) {
        last = beatNow;
        beat('click');
      }
      return t > RUNS + 0.9;
    },
  };
}
export const thousandsAt = (t: number, thousands: number) => Math.min(1, t / RUNS) * thousands;
