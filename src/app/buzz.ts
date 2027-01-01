import type { SoundName } from '../audio';
import { device } from './device';
import type { Touch } from './native';

/** Milliseconds that the player's own phone buzzes, rests, buzzes, and how strongly, 1 to 255. */
interface Feel {
  times: number[];
  strength: number;
  /** Short ones are left to the phone, which knows best how they feel in it. */
  touch?: Touch;
}
const FEELS = {
  /** A dial goes from one notch to the next. */
  notch: { times: [4], strength: 45, touch: 'notch' },
  /** A key goes down, a letter is typed, something is chosen. */
  key: { times: [8], strength: 95, touch: 'key' },
  /** Something is done for good. */
  done: { times: [14, 70, 22], strength: 130 },
  /** It may not be. */
  not: { times: [18, 50, 18], strength: 170 },
  /** Somebody rings. */
  ring: { times: [380, 260, 380], strength: 200 },
  /** Something has broken, or has only just not. */
  crash: { times: [70, 40, 130], strength: 255 },
  /** It has become too warm to ignore. */
  warm: { times: [30, 60, 30, 60, 90], strength: 150 },
} satisfies Record<string, Feel>;

let on = true;
/** The player may not want any of it. */
export function setBuzzing(wanted: boolean) {
  on = wanted;
}
/** Whether there is anything here that could buzz. */
export const canBuzz = () => !!device() || 'vibrate' in navigator;

/** Lets the player's phone buzz, where it can and may. Nothing depends on it. */
export function buzz(what: keyof typeof FEELS) {
  if (!on) return;
  const { times, strength, touch }: Feel = FEELS[what];
  const app = device();
  // The app begins with a rest. Browsers begin at once, and know only one strength.
  if (app) app.feel([0, ...times], [0, ...times.map((_, i) => (i % 2 ? 0 : strength))], touch);
  else navigator.vibrate?.(times);
}

/** What goes with a sound. Only in the app: a browser buzzes all alike, and that soon gets too much. */
const WITH: Partial<Record<SoundName, keyof typeof FEELS>> = {
  tick: 'notch',
  pick: 'key',
  lock: 'key',
  stamp: 'done',
  success: 'done',
  error: 'not',
};
export function buzzWith(sound: SoundName) {
  const feel = WITH[sound];
  if (feel && device()) buzz(feel);
}
