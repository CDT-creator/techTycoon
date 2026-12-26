import { Box3, Vector3 } from 'three';
import { fit, type View } from '../studio';
import { smooth, span } from './motion';

type Framed = Required<View>;

/** How large a box of space looks from an angle, and where to point the camera to centre it. */
function outline(space: Box3, yaw: number, pitch: number) {
  const towards = new Vector3(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  );
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const up = towards.clone().cross(right);
  const [low, high] = [new Vector3().setScalar(Infinity), new Vector3().setScalar(-Infinity)];
  const corner = new Vector3();
  for (let i = 0; i < 8; i++) {
    corner.set(
      i & 1 ? space.max.x : space.min.x,
      i & 2 ? space.max.y : space.min.y,
      i & 4 ? space.max.z : space.min.z,
    );
    const seen = new Vector3(corner.dot(right), corner.dot(up), corner.dot(towards));
    low.min(seen);
    high.max(seen);
  }
  const y = (low.y + high.y) / 2 / Math.cos(pitch);
  return {
    x: (low.x + high.x) / 2,
    y,
    width: high.x - low.x,
    height: high.y - low.y,
    /** How far in front of the point the camera turns about. */
    depth: (low.z + high.z) / 2 + (high.z - low.z) * 0.2 - y * Math.sin(pitch),
  };
}

/** The view from an angle in which a box of space just fits, with some air round it. */
export function frame(space: Box3, yaw: number, pitch: number, air = 1.12): Framed {
  const { x, y, width, height, depth } = outline(space, yaw, pitch);
  return { yaw, pitch, x, y, distance: fit(0, height * air) + depth, aspect: width / height };
}

/**
 * The same for something wide that stands far behind the middle of the scene. The
 * studio steps back from the middle to fit the width, which is not far enough here,
 * so this allows for the width of a phone screen from the start.
 */
export function frameBehind(space: Box3, yaw: number, pitch: number, air: number): View {
  const { x, y, width, height, depth } = outline(space, yaw, pitch);
  return { yaw, pitch, x, y, distance: fit(width * air, height * air) + depth };
}

export interface Shot {
  at: number;
  view: Framed;
}

/** A smooth camera path through some shots. */
export function between(shots: Shot[], time: number): View {
  const next = shots.findIndex((s) => s.at > time);
  if (next === 0) return shots[0]!.view;
  if (next < 0) return shots.at(-1)!.view;
  const a = shots[next - 1]!;
  const b = shots[next]!;
  const t = smooth(span(time, a.at, b.at));
  const view = { ...a.view };
  for (const key of ['yaw', 'pitch', 'distance', 'x', 'y', 'aspect'] as const)
    view[key] += (b.view[key] - a.view[key]) * t;
  return view;
}
