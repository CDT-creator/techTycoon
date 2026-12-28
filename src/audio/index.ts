/** Music and sounds. Everything is made in code; nothing is downloaded. */
import { Effects, type SoundName } from './effects';
import { music } from './music';
import { wake } from './rig';

export type { SoundName } from './effects';
export { playOnPhone, type PhoneSpeakers } from './phone';
export type { TrackInfo } from './music';
export type { Mood } from './score';
export { music };

let on = true;
let effects: Effects | null = null;

/** Turns interface sounds on or off. The music has its own volume. */
export function setSounds(enabled: boolean) {
  on = enabled;
}

const made = (): Effects | null => {
  const rig = on ? wake() : null;
  if (!rig) return null;
  return (effects ??= new Effects(rig.ctx, rig.desk.sounds));
};

/** Plays a small interface sound. Call it from a tap or a key press. */
export const sound = (name: SoundName) => made()?.play(name, music.tonic);
/** Makes a long sound while nothing moves, so that it comes at once when it is needed. */
export const prepareSound = (name: SoundName) => void made()?.prepare(name);
