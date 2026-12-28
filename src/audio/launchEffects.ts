/** The sounds of launch day: a hall that falls silent, light on glass, applause, and paper on a desk. */
import {
  add,
  bandpass,
  edges,
  noise,
  peak,
  ring,
  type Samples,
  seconds,
  shape,
  soften,
} from './dsp';
import { air, bells, type Effect, RATE, touch, wood } from './made';
import type { Rng } from './theory';

export type LaunchSound = 'hush' | 'dawn' | 'glint' | 'crate' | 'applause' | 'paper' | 'stamp';

/** Something heavy far away: a low knock with a room round it. */
function boom(out: Samples, r: Rng, at: number, hertz: number, decay: number, level: number) {
  const x = new Float32Array(Math.max(1, out.length - seconds(RATE, at)));
  ring([x], RATE, { hertz, level, decay });
  ring([x], RATE, { hertz: hertz * 1.51, level: level * 0.35, decay: decay * 0.5 });
  const thud = soften(noise(seconds(RATE, 0.09), r), RATE, 240);
  add(
    x,
    shape(thud, RATE, (t) => Math.exp(-t / 0.018)),
    level * 2.4,
  );
  edges(x, RATE, 0.004, 0.02);
  add(out, x, 1, seconds(RATE, at));
}

/** One pair of hands: a short, hollow burst. No two are the same size, or sit in the same row. */
function clap(out: Samples, r: Rng, at: number, level: number) {
  const x = bandpass(noise(seconds(RATE, 0.03), r), RATE, 800 + r() * 1300, 1.1 + r());
  add(
    out,
    shape(x, RATE, (t) => Math.exp(-t / (0.004 + r() * 0.0002))),
    level,
    seconds(RATE, at),
  );
}

/** Sheets of paper: many small tears close together, louder in the middle. */
function rustle(out: Samples, r: Rng, at: number, length: number, level: number) {
  for (let t = 0; t < length; t += 0.004 + r() * 0.014) {
    const swell = Math.sin((Math.PI * t) / length);
    const x = bandpass(noise(seconds(RATE, 0.008), r), RATE, 2200 + r() * 3600, 0.8);
    add(
      out,
      shape(x, RATE, (s) => Math.exp(-s / 0.0022)),
      level * swell * (0.35 + r() * 0.65),
      seconds(RATE, at + t),
    );
  }
}

export const launchEffects: Record<LaunchSound, Effect> = {
  // Two switches far up under the roof, and the last whispers.
  hush: {
    level: 0.13,
    length: 1.9,
    make(out, r) {
      air(out, r, 900, 420, 1.5, 0.35);
      boom(out, r, 0.05, 74, 0.22, 0.5);
      boom(out, r, 0.62, 62, 0.3, 0.62);
      touch(out, r, 0.4, 0.05);
      touch(out, r, 0.5, 0.62);
    },
  },
  // The first light: a low chord that comes up from nowhere, and air over it.
  dawn: {
    level: 0.17,
    length: 3.4,
    tuned: true,
    make(out, r) {
      const x = new Float32Array(out.length);
      for (const [hertz, level] of [
        [65.41, 1],
        [98, 0.7],
        [130.81, 0.55],
        [196, 0.32],
        [293.66, 0.16],
      ] as const)
        for (const detune of [0.9975, 1, 1.003])
          ring([x], RATE, { hertz: hertz * detune, level: level / 3, decay: 1.5, phase: r() * 6 });
      edges(x, RATE, 1.1, 1.2);
      add(out, x, 1);
      air(out, r, 380, 2600, 2.2, 0.28, 0.2);
    },
  },
  // Light that runs along an edge of glass.
  glint: {
    level: 0.14,
    length: 1.9,
    tuned: true,
    make(out, r) {
      air(out, r, 1800, 6200, 0.42, 0.3);
      bells(
        out,
        [
          [0.05, 783.99, 0.5],
          [0.13, 1174.66, 0.38],
          [0.2, 1567.98, 0.22],
        ],
        0.42,
      );
      boom(out, r, 0, 98, 0.2, 0.42);
    },
  },
  // A box put down on boards.
  crate: {
    level: 0.18,
    length: 0.9,
    make(out, r) {
      air(out, r, 700, 260, 0.24, 0.5);
      boom(out, r, 0.2, 92, 0.12, 0.8);
      wood(out, 0.2, 240, 0.03, 0.6);
      wood(out, 0.245, 205, 0.022, 0.24);
      touch(out, r, 0.8, 0.2);
    },
  },
  // A hall of two hundred people who mean it, and a chord under them.
  applause: {
    level: 0.25,
    length: 4.6,
    make(out, r) {
      // Hands start one after another, keep a rhythm of their own, and tire.
      const hands = new Float32Array(out.length);
      for (let person = 0; person < 74; person++) {
        const from = 0.05 + r() ** 1.6 * 0.9;
        const until = 2 + r() * 2.2;
        const every = 0.17 + r() * 0.1;
        const near = 0.12 + r() ** 3 * 0.8;
        for (let t = from; t < until; t += every * (0.9 + r() * 0.2))
          clap(hands, r, t, near * Math.min(1, (until - t) / 1.2) * (0.6 + r() * 0.4));
      }
      const chord = new Float32Array(out.length);
      for (const hertz of [130.81, 196, 261.63, 392, 659.25])
        ring([chord], RATE, { hertz, level: 0.5, decay: 1.1, phase: r() * 6 });
      edges(chord, RATE, 0.02, 0.8);
      add(out, hands, 1 / peak([hands]));
      add(out, chord, 0.34 / peak([chord]));
    },
  },
  // A cutting that lands on a desk.
  paper: {
    level: 0.13,
    length: 0.5,
    make(out, r) {
      rustle(out, r, 0, 0.2, 0.8);
      wood(out, 0.17, 310, 0.014, 0.5);
      touch(out, r, 0.9, 0.17);
      rustle(out, r, 0.2, 0.1, 0.3);
    },
  },
  // A rubber stamp on a pile of paper.
  stamp: {
    level: 0.17,
    length: 0.34,
    make(out, r) {
      boom(out, r, 0.004, 128, 0.05, 0.8);
      wood(out, 0.004, 340, 0.018, 0.5);
      touch(out, r, 0.7);
    },
  },
};
