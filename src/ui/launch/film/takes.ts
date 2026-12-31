import type { Shown } from '../../../business';
import type { Focus } from '../../../three/phone/model';
import type { View } from '../../../three/view';

/** The evening in the hall, one beat for each tap. */
export const BEATS = ['hall', 'dawn', 'first', 'second', 'third', 'box', 'name'] as const;
export type Beat = (typeof BEATS)[number];
/** Three beats go up close, one for each thing the phone does best. */
export const CLOSE: readonly Beat[] = ['first', 'second', 'third'];
export const closeUp = (beat: Beat) => CLOSE.indexOf(beat);

/** What the camera looks at while a line is said. */
export const FOCUS: Record<Shown, Focus> = {
  whole: 'whole',
  back: 'back',
  edge: 'profile',
  screen: 'front',
  lenses: 'lenses',
  battery: 'battery',
  chip: 'chip',
  cooling: 'cooling',
  radio: 'radio',
  reader: 'reader',
};

/** A value on its way: what it is at each moment, in seconds. Between them it moves smoothly. */
export type Track = readonly (readonly [at: number, value: number])[];

/**
 * One beat as a film camera would do it. The camera goes from the first view to the last, and then
 * creeps on for a while, so that the picture lives until the next tap.
 */
export interface Take {
  views: readonly { at: number; view: View }[];
  /** How far it goes on after the last view, and for how long. */
  creep: { yaw: number; nearer: number; seconds: number };
  /** How bright the light on the product is. 1 is the light of the lab. */
  light: Track;
  /** How far the lamps have been carried round the product, in radians. Half a turn is light from behind. */
  sweep: Track;
  /** Where a lamp is held close beside what is seen, for the outside of a phone. */
  rake?: Track;
}

/** Nearer than the lab goes, because on a stage nothing else has to be in the picture. */
const NEARER = 0.86;
/** Everything goes black for a blink, so that a cut is a cut. */
const BLACK = 0.14;

/**
 * How far the lamp beside the phone stands to the side, as a share of the distance of the camera, and where it goes. It
 * never comes over the phone itself, or it would be seen in it as a white spot.
 */
const RAKE = { from: 0.56, to: 0.34 };

/** A cut to a part of the phone: out of the dark at an angle, then past it while the light runs over it. */
export function closeTake(end: View, which: number, outside = false): Take {
  const side = which % 2 ? -1 : 1;
  const near = { ...end, distance: end.distance * NEARER };
  const start: View = {
    ...near,
    yaw: near.yaw + side * 0.5,
    pitch: near.pitch + 0.1,
    distance: near.distance * 1.22,
  };
  return {
    views: [
      { at: BLACK, view: start },
      { at: 2.5, view: near },
    ],
    creep: { yaw: -side * 0.13, nearer: 0.955, seconds: 11 },
    light: [
      [0, 0],
      [BLACK, 0],
      [1.1, 1.08],
      [2.4, 1],
    ],
    sweep: [
      [0, side * 2.1],
      [BLACK, side * 2.1],
      [2.3, side * 0.3],
      [13, -side * 0.1],
    ],
    ...(outside && {
      rake: [
        [BLACK, side * RAKE.from],
        [13.5, side * RAKE.to],
      ],
    }),
  };
}

/**
 * Where that lamp is, in the scene: beside the middle of the picture and a little above it, so close to the surface
 * that the light runs over it.
 */
export function rakeAt({ yaw, distance, x, y }: View, aside: number): [number, number, number] {
  const [right, up, near] = [x + aside * distance, y + distance * 0.17, distance * 0.13];
  return [
    right * Math.cos(yaw) + near * Math.sin(yaw),
    up,
    -right * Math.sin(yaw) + near * Math.cos(yaw),
  ];
}

/** The phone comes out of the dark: an edge of light first, then the lamps come round to its face. */
export function dawnTake(whole: View): Take {
  const behind: View = {
    ...whole,
    yaw: whole.yaw + Math.PI * 0.94,
    distance: whole.distance * 0.94,
  };
  return {
    views: [
      { at: 1.5, view: behind },
      { at: 5.4, view: whole },
    ],
    creep: { yaw: 0.16, nearer: 0.98, seconds: 9 },
    light: [
      [0, 0],
      [1.4, 0],
      [2.4, 0.42],
      [3.5, 0.55],
      [5.2, 1],
    ],
    sweep: [
      [0, Math.PI],
      [2.7, Math.PI * 0.92],
      [5.2, 0.2],
    ],
  };
}
/** Seconds into the dawn at which the screen of the phone wakes up. */
export const WAKES = 3.9;

/** The phone beside its box, from the side of the box to the front of both. */
export function boxTake(both: View): Take {
  const start: View = { ...both, yaw: both.yaw - 0.6, distance: both.distance * 0.94 };
  return {
    views: [
      { at: BLACK, view: start },
      { at: 2.6, view: both },
    ],
    creep: { yaw: 0.12, nearer: 0.98, seconds: 10 },
    light: [
      [0, 0],
      [BLACK, 0],
      [1.1, 0.95],
      [2, 1],
    ],
    sweep: [
      [0, -1.9],
      [2.4, 0.2],
    ],
  };
}

/** The last picture: the camera falls back to the end of the hall, and stays there. */
export function nameTake(from: View, wide: View): Take {
  return {
    views: [
      { at: 0, view: from },
      { at: 2.4, view: wide },
    ],
    creep: { yaw: 0.2, nearer: 1, seconds: 14 },
    light: [
      [0, 1],
      [0.35, 1.32],
      [1.6, 1],
    ],
    sweep: [
      [0, 0.2],
      [0.5, 0.6],
      [2, 0.2],
    ],
  };
}

export const lengthOf = ({ views, creep }: Take) => views.at(-1)!.at + creep.seconds;

const ease = (t: number) => t * t * (3 - 2 * t);
/** Leaves quickly and lands slowly, as a heavy head on a tripod does. */
const glide = (t: number) => 1 - (1 - t) ** 3;
const share = (t: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (t - from) / Math.max(to - from, 1e-6)));

export function valueAt(track: Track, time: number): number {
  const next = track.findIndex(([at]) => at > time);
  if (next === 0) return track[0]![1];
  if (next < 0) return track.at(-1)![1];
  const [[from, a], [to, b]] = [track[next - 1]!, track[next]!];
  return a + (b - a) * ease(share(time, from, to));
}

/** Where the camera is at a moment of a take. */
export function viewAt({ views, creep }: Take, time: number): View {
  const last = views.at(-1)!;
  if (time >= last.at) {
    const on = glide(share(time, last.at, last.at + creep.seconds));
    const { view } = last;
    return {
      ...view,
      yaw: view.yaw + creep.yaw * on,
      distance: view.distance * (1 + (creep.nearer - 1) * on),
    };
  }
  const next = views.findIndex(({ at }) => at > time);
  if (next <= 0) return views[0]!.view;
  const [a, b] = [views[next - 1]!, views[next]!];
  const t = glide(share(time, a.at, b.at));
  const between = (from = 0, to = from) => from + (to - from) * t;
  return {
    yaw: between(a.view.yaw, b.view.yaw),
    pitch: between(a.view.pitch, b.view.pitch),
    distance: between(a.view.distance, b.view.distance),
    x: between(a.view.x, b.view.x),
    y: between(a.view.y, b.view.y),
    ...(b.view.aspect !== undefined && { aspect: between(a.view.aspect, b.view.aspect) }),
  };
}
