/** What a prototype sounds like when it meets stone, water and a pair of rails. */
import { add, bandpass, edges, noise, ring, type Samples, seconds, shape, soften } from './dsp';
import { air, type Effect, RATE, touch, wood } from './made';
import type { Rng } from './theory';

export type RigSound =
  'thud' | 'crack' | 'splash' | 'bubbles' | 'creak' | 'snap' | 'click' | 'chill';

/** A burst of hiss that dies away, in a band. */
function hiss(out: Samples, r: Rng, hertz: number, decay: number, level: number, at = 0) {
  const x = bandpass(noise(seconds(RATE, decay * 7), r), RATE, hertz, 0.7);
  add(
    out,
    shape(x, RATE, (t) => Math.exp(-t / decay)),
    level,
    seconds(RATE, at),
  );
}

/** Small splinters of glass, each a short high ring. */
function splinters(out: Samples, r: Rng, from: number, to: number, count: number) {
  for (let i = 0; i < count; i++) {
    const at = from + (to - from) * r() ** 1.8;
    const x = new Float32Array(Math.max(1, out.length - seconds(RATE, at)));
    ring([x], RATE, {
      hertz: 2600 + r() * 5200,
      level: 0.2 + r() * 0.5,
      decay: 0.008 + r() * 0.03,
    });
    edges(x, RATE, 0.0006, 0.01);
    add(out, x, 1, seconds(RATE, at));
  }
}

export const rigEffects: Record<RigSound, Effect> = {
  thud: {
    level: 0.25,
    length: 0.5,
    make(out, r) {
      wood(out, 0, 96, 0.07);
      wood(out, 0.002, 310, 0.02, 0.5);
      hiss(out, r, 900, 0.012, 0.9);
      wood(out, 0.17, 140, 0.03, 0.3);
      wood(out, 0.27, 170, 0.02, 0.16);
    },
  },
  crack: {
    level: 0.25,
    length: 0.8,
    make(out, r) {
      wood(out, 0, 110, 0.05, 0.8);
      hiss(out, r, 3800, 0.014, 1.6);
      splinters(out, r, 0, 0.5, 34);
    },
  },
  splash: {
    level: 0.23,
    length: 1,
    make(out, r) {
      hiss(out, r, 1100, 0.11, 1.2);
      hiss(out, r, 2600, 0.07, 0.6, 0.05);
      air(out, r, 260, 120, 0.4, 1.6, 0.04);
    },
  },
  bubbles: {
    level: 0.16,
    length: 0.9,
    gap: 400,
    make(out, r) {
      for (let i = 0; i < 9; i++) {
        const at = i * 0.085 + r() * 0.04;
        const x = new Float32Array(seconds(RATE, 0.06));
        const base = 420 + r() * 700;
        // A bubble gets smaller as it rises, and its note climbs.
        for (let n = 0; n < x.length; n++) {
          const t = n / RATE;
          x[n] = Math.sin(2 * Math.PI * (base + 5200 * t) * t) * Math.exp(-t / 0.014);
        }
        edges(x, RATE, 0.001, 0.01);
        add(out, x, 0.5 + r() * 0.5, seconds(RATE, at));
      }
    },
  },
  creak: {
    level: 0.2,
    length: 0.8,
    gap: 300,
    make(out, r) {
      for (let i = 0; i < 13; i++)
        wood(out, i * 0.05 + r() * 0.018, 210 + i * 16 + r() * 40, 0.012, 0.4 + r() * 0.5);
    },
  },
  snap: {
    level: 0.24,
    length: 0.35,
    make(out, r) {
      hiss(out, r, 2400, 0.007, 1.6);
      wood(out, 0, 520, 0.018);
      wood(out, 0.012, 240, 0.03, 0.8);
    },
  },
  click: {
    level: 0.08,
    length: 0.05,
    gap: 40,
    make(out, r) {
      wood(out, 0, 1500, 0.004);
      touch(out, r, 0.6);
      wood(out, 0.018, 1150, 0.004, 0.6);
    },
  },
  chill: {
    level: 0.13,
    length: 1.4,
    make(out, r) {
      const x = soften(noise(out.length, r), RATE, 1800);
      shape(x, RATE, (t) => Math.sin(Math.min(1, t / 1.4) * Math.PI) ** 2);
      add(out, x, 1);
      splinters(out, r, 0.3, 1.2, 9);
    },
  },
};
