/** Interface sounds: small, soft and woody, made once and then reused. */
import { toBuffer } from './desk';
import { edges, peak, type Samples, scale, seconds } from './dsp';
import { launchEffects, type LaunchSound } from './launchEffects';
import { air, bells, type Effect, RATE, touch, wood } from './made';
import { rigEffects, type RigSound } from './rigEffects';
import { rng } from './theory';

export type SoundName =
  | 'tap'
  | 'pick'
  | 'tick'
  | 'open'
  | 'close'
  | 'undo'
  | 'error'
  | 'success'
  | 'lock'
  | 'lid'
  | 'reveal'
  | RigSound
  | LaunchSound;

const EFFECTS: Record<SoundName, Effect> = {
  ...rigEffects,
  ...launchEffects,
  tap: {
    level: 0.1,
    length: 0.09,
    make(out, r) {
      wood(out, 0, 690, 0.011);
      touch(out, r, 0.5);
    },
  },
  pick: {
    level: 0.15,
    length: 0.18,
    make(out, r) {
      wood(out, 0, 455, 0.026);
      wood(out, 0.004, 905, 0.012, 0.4);
      touch(out, r, 0.4);
    },
  },
  tick: {
    level: 0.045,
    length: 0.03,
    gap: 45,
    make(out, r) {
      wood(out, 0, 1240, 0.0045);
      touch(out, r, 0.3);
    },
  },
  open: {
    level: 0.11,
    length: 0.3,
    make(out, r) {
      air(out, r, 420, 1500, 0.2, 0.9);
      wood(out, 0.13, 520, 0.018, 0.7);
    },
  },
  close: {
    level: 0.11,
    length: 0.28,
    make(out, r) {
      air(out, r, 1300, 360, 0.17, 0.9);
      wood(out, 0.1, 370, 0.022, 0.8);
    },
  },
  undo: {
    level: 0.12,
    length: 0.26,
    make(out, r) {
      wood(out, 0, 610, 0.016, 0.8);
      wood(out, 0.075, 430, 0.022);
      touch(out, r, 0.3);
    },
  },
  error: {
    level: 0.2,
    length: 0.42,
    make(out, r) {
      wood(out, 0, 252, 0.036);
      wood(out, 0.13, 224, 0.045, 0.9);
      touch(out, r, 0.25);
    },
  },
  success: {
    level: 0.15,
    length: 1.1,
    tuned: true,
    make(out, r) {
      wood(out, 0, 392, 0.03, 0.5);
      bells(
        out,
        [
          [0, 392, 0.7],
          [0.09, 523.25, 0.8],
          [0.19, 784, 0.6],
        ],
        0.2,
      );
      touch(out, r, 0.2);
    },
  },
  lock: {
    level: 0.17,
    length: 0.3,
    make(out, r) {
      touch(out, r, 0.6);
      wood(out, 0.002, 1180, 0.006, 0.4);
      wood(out, 0.055, 720, 0.012, 0.7);
      wood(out, 0.058, 165, 0.035);
      touch(out, r, 0.7, 0.055);
    },
  },
  lid: {
    level: 0.16,
    length: 0.85,
    make(out, r) {
      air(out, r, 520, 820, 0.62, 1);
      air(out, r, 180, 110, 0.26, 1.6, 0.5);
      wood(out, 0.56, 150, 0.04, 0.8);
      wood(out, 0.6, 290, 0.018, 0.3);
    },
  },
  reveal: {
    level: 0.2,
    length: 3.2,
    tuned: true,
    make(out, r) {
      air(out, r, 700, 3200, 1.3, 0.3);
      bells(
        out,
        [
          [0, 261.63, 0.8],
          [0.11, 392, 0.7],
          [0.24, 523.25, 0.65],
          [0.4, 784, 0.5],
          [0.6, 1046.5, 0.4],
          [0.84, 1568, 0.22],
        ],
        0.75,
      );
    },
  },
};

/** The samples of one effect. Tuned ones are written in C. */
export function renderEffect(name: SoundName): Samples {
  const { level, length, make } = EFFECTS[name];
  const out = new Float32Array(seconds(RATE, length));
  make(out, rng(name.length * 131 + name.charCodeAt(0)));
  edges(out, RATE, 0, Math.min(0.4, length * 0.3));
  scale([out], level / peak([out]));
  return out;
}

export const soundNames = Object.keys(EFFECTS) as SoundName[];

export class Effects {
  private buffers = new Map<SoundName, AudioBuffer>();
  private last = new Map<SoundName, number>();

  constructor(
    private ctx: BaseAudioContext,
    private out: AudioNode,
  ) {}

  /** Makes a sound ahead of its moment. The long ones take a frame or two. */
  prepare(name: SoundName): AudioBuffer {
    let buffer = this.buffers.get(name);
    if (!buffer) {
      buffer = toBuffer(this.ctx, [renderEffect(name)], RATE);
      this.buffers.set(name, buffer);
    }
    return buffer;
  }

  /** `tonic` is the pitch class of the music's key, so tuned sounds fit it. */
  play(name: SoundName, tonic = 0) {
    const { tuned, gap = 25 } = EFFECTS[name];
    const now = performance.now();
    if (now - (this.last.get(name) ?? -1000) < gap) return;
    this.last.set(name, now);
    const buffer = this.prepare(name);
    const shift = tonic > 6 ? tonic - 12 : tonic;
    // No two taps on a real button sound quite the same.
    const playbackRate = tuned ? 2 ** (shift / 12) : 0.97 + Math.random() * 0.06;
    const source = new AudioBufferSourceNode(this.ctx, { buffer, playbackRate });
    const level = new GainNode(this.ctx, { gain: 0.88 + Math.random() * 0.12 });
    source.connect(level).connect(this.out);
    source.start();
  }
}
