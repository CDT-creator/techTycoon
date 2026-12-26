/** Music and sounds. Everything is made in code; nothing is downloaded. */
import { Effects, type SoundName } from './effects';
import { music } from './music';
import { wake } from './rig';

export type { SoundName } from './effects';
export type { TrackInfo } from './music';
export type { Mood } from './score';
export { music };

let on = true;
let effects: Effects | null = null;

/** Turns interface sounds on or off. The music has its own volume. */
export function setSounds(enabled: boolean) {
  on = enabled;
}

/** Plays a small interface sound. Call it from a tap or a key press. */
export function sound(name: SoundName) {
  if (!on) return;
  const rig = wake();
  if (!rig) return;
  effects ??= new Effects(rig.ctx, rig.desk.sounds);
  effects.play(name, music.tonic);
}
