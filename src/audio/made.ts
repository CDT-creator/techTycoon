/** What the small sounds are made of: a knock on wood, moving air, a fingertip and a bell. */
import { add, bandpass, edges, Filter, noise, ring, type Samples, seconds, shape } from './dsp';
import type { Rng } from './theory';

export interface Effect {
  /** Highest point of the wave. Kept low: these should be felt more than heard. */
  level: number;
  length: number;
  /** Has a clear pitch, so it is moved into the key of the music. */
  tuned?: boolean;
  /** Shortest time between two of them, in milliseconds. */
  gap?: number;
  make(out: Samples, r: Rng): void;
}

export const RATE = 44100;

/** A knock on a piece of wood: a few overtones that die at once. */
export function wood(out: Samples, at: number, hertz: number, decay: number, level = 1) {
  const x = new Float32Array(Math.max(1, out.length - seconds(RATE, at)));
  ring([x], RATE, { hertz, level, decay });
  ring([x], RATE, { hertz: hertz * 2.76, level: level * 0.3, decay: decay * 0.4 });
  ring([x], RATE, { hertz: hertz * 4.9, level: level * 0.1, decay: decay * 0.2 });
  edges(x, RATE, 0.0012, 0.004);
  add(out, x, 1, seconds(RATE, at));
}

/** Air moving: noise in a band that slides from one pitch to another. */
export function air(
  out: Samples,
  r: Rng,
  from: number,
  to: number,
  length: number,
  level: number,
  at = 0,
) {
  const x = noise(seconds(RATE, length), r);
  const f = new Filter(RATE);
  for (let i = 0; i < x.length; i++) {
    const t = i / x.length;
    f.step(x[i]!, from * (to / from) ** t, 2);
    x[i] = f.band * Math.sin(Math.PI * t) ** 1.6;
  }
  add(out, x, level, seconds(RATE, at));
}

/** The smallest scrape of a fingertip. */
export function touch(out: Samples, r: Rng, level: number, at = 0) {
  const x = bandpass(noise(seconds(RATE, 0.02), r), RATE, 1500, 0.8);
  add(
    out,
    shape(x, RATE, (t) => Math.exp(-t / 0.0025)),
    level,
    seconds(RATE, at),
  );
}

/** Notes of a soft bell, each starting a little after the last. */
export function bells(
  out: Samples,
  notes: readonly (readonly [at: number, hertz: number, level: number])[],
  decay: number,
) {
  for (const [at, hertz, level] of notes) {
    const x = new Float32Array(out.length - seconds(RATE, at));
    ring([x], RATE, { hertz, level, decay });
    ring([x], RATE, { hertz: hertz * 2.003, level: level * 0.22, decay: decay * 0.5 });
    ring([x], RATE, { hertz: hertz * 3.98, level: level * 0.07, decay: decay * 0.16 });
    edges(x, RATE, 0.006, 0.01);
    add(out, x, 1, seconds(RATE, at));
  }
}
