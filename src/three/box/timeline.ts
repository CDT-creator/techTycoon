import { heavy, hop, span } from './motion';

/** Everything that can move, as plain numbers. All run from 0 to 1 except `turn`. */
export interface Pose {
  /** 0 hangs in front of the backdrop, 1 is on the table. Most styles lie down on the way. */
  table: number;
  seal: number;
  open: number;
  /** The tray lifts so things can come out from under it. */
  lift: number;
  /** Things from the box, from packed to laid out in front of it. */
  items: number;
  /** The phone, from the tray to the air above it. */
  rise: number;
  /** Turns of the phone once it is up, in radians. */
  turn: number;
  awake: boolean;
}

export type UnboxStage = 'sealed' | 'opening' | 'reveal' | 'turn' | 'wake' | 'done';
export const STAGES: { stage: UnboxStage; at: number }[] = [
  { stage: 'sealed', at: 0 },
  { stage: 'opening', at: 1 },
  { stage: 'reveal', at: 4.9 },
  { stage: 'turn', at: 6.3 },
  { stage: 'wake', at: 9.1 },
  { stage: 'done', at: 11.6 },
];
/** Seconds from the first frame to the last. */
export const LENGTH = STAGES.at(-1)!.at;

/** `open` at which the lid is off and the phone is in view. Beyond it the contents come out. */
export const LID_OFF = 0.62;

/** The pose for a setting of `open`. */
export function poseAt(open: number): Pose {
  const out = span(open, LID_OFF, 1);
  return {
    table: heavy(span(open, 0.05, 0.28)),
    seal: span(open, 0, 0.14),
    open: span(open, 0.12, LID_OFF),
    lift: hop(span(out, 0, 0.85)),
    items: out,
    rise: 0,
    turn: 0,
    awake: open > 0.98,
  };
}

/** The setting of `open` closest to a pose, for picking up where an unboxing was left. */
export function openOf({ seal, open, items }: Pose): number {
  if (items > 0) return LID_OFF + items * (1 - LID_OFF);
  return open > 0 ? 0.12 + open * (LID_OFF - 0.12) : seal * 0.12;
}

/** The pose at a moment of the unboxing, in seconds. */
export function unboxAt(time: number): Pose {
  const toBack = heavy(span(time, 6.3, 7.7), 2.4);
  const toFront = heavy(span(time, 8.1, 9.3), 2.4);
  return {
    table: heavy(span(time, 1.6, 2.7)),
    seal: span(time, 0.8, 1.9),
    open: span(time, 2, 5.3),
    lift: hop(span(time, 9.4, 11.1)),
    items: span(time, 9.6, 11.5),
    rise: span(time, 5, 6.6),
    turn: Math.PI * (toBack + toFront),
    awake: time >= 9.1,
  };
}

/** With motion turned down, the unboxing is a row of stills: the moments shown, a beat each. */
const STILLS = [0, 5, 6.4, 7.9, 9.5, LENGTH];
export const BEAT = 1.1;
export const stillAt = (time: number) =>
  STILLS[Math.min(STILLS.length - 1, Math.floor(time / BEAT))]!;
