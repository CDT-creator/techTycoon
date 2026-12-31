import { edgeLayout, frontLayout } from '../../../design/layout';
import { ease, type Play, type Stage } from './play';
import { block, part, rod } from './props';

/** How often a second the plug and the finger are seen at work. They are quicker than that. */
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
  let time = 0;
  let last = 0;
  let broke = false;
  const work = (dt: number) => {
    time += dt;
    const out = (1 - Math.cos(time * PLUGS * Math.PI * 2)) * 0.62;
    const up = (1 - Math.cos(time * PRESSES * Math.PI * 2)) * 0.34;
    return { out, up };
  };
  return {
    view: { yaw: 0, pitch: 0, distance: h * 2.7, x: 0, y: -h * 0.3, aspect: 0.8 },
    rest() {
      time = last = 0;
      broke = false;
      model.screenOn = true;
      place(1.2, 0.6);
    },
    follow(setting, _result, dt) {
      if (setting.test !== 'wear') return;
      const { out, up } = work(dt);
      place(out, up);
      const now = Math.floor(time * PLUGS);
      if (now === last) return;
      last = now;
      beat('click');
    },
    end(t, dt, _setting, result) {
      if (result.held) {
        place(1.2 * ease(t, 0, 0.4), 0.6 * ease(t, 0, 0.4));
        return t > 0.7;
      }
      if (!broke) beat('snap');
      broke = true;
      // A worn plug no longer holds, and hangs from its hole. A worn key stays down.
      const { out, up } = work(t < 0.7 ? dt : 0);
      const fallen = ease(t, 0, 0.5);
      if (result.place === 'port') place(0.3 + fallen * 1.5, up, fallen * 0.32);
      else place(out, -0.1);
      return t > 1.2;
    },
  };
}
