/**
 * The instruments. Each one works out a note as a list of samples ahead of time,
 * so playing it later costs the phone almost nothing. Pure and repeatable.
 */
import {
  add,
  bandpass,
  edges,
  Filter,
  inverseFourier,
  noise,
  peak,
  presence,
  ring,
  type Samples,
  scale,
  seconds,
  shape,
  soften,
  thin,
  trimTail,
} from './dsp';
import { DRUM, type InstrumentId, SWELL_PEAK } from './score';
import { hertz, type Rng, rng, seedOf } from './theory';

export interface Instrument {
  /** Samples a second. Dark sounds need fewer. */
  rate: number;
  /** Semitones between recorded notes. Notes in between are sped up or slowed down. */
  step: number;
  /** How hard each recorded layer is played, 0 to 1. */
  layers: readonly number[];
  /** Different takes of the same note, so repeats do not sound like a machine. */
  takes?: number;
  /** Seconds the note fades for after it is let go. */
  release: number;
  /** Seconds to swell in, for sounds that repeat for as long as they are held. */
  swell?: number;
  render(pitch: number, hard: number, rate: number, r: Rng): Samples[];
}

const TWO_PI = Math.PI * 2;
const blank = (rate: number, length: number) => new Float32Array(seconds(rate, length));

/** The soft bump of a hammer, mallet or finger. */
function knock(rate: number, r: Rng, low: number, high: number, length: number): Samples {
  const x = noise(seconds(rate, length * 5), r);
  soften(soften(x, rate, high), rate, high);
  thin(x, rate, low);
  return shape(x, rate, (t) => Math.min(1, t / 0.003) * Math.exp(-t / length));
}

/** An upright piano with a strip of felt between hammers and strings. */
function piano(pitch: number, hard: number, rate: number, r: Rng): Samples[] {
  const f0 = hertz(pitch);
  const body = 4.6 * 2 ** (-(pitch - 40) / 17);
  const length = Math.min(2.8, 0.8 + body * 2.2);
  const out = [blank(rate, length), blank(rate, length)];
  const stiff = 0.00022 * 2 ** ((pitch - 60) / 9);
  const bright = 520 + 1250 * hard + f0 * 0.7;
  for (let k = 1; k <= 28; k++) {
    const f = k * f0 * Math.sqrt(1 + stiff * k * k);
    if (f > 7500) break;
    const level =
      k ** -0.75 * Math.exp(-f / bright) * (0.25 + Math.abs(Math.sin(Math.PI * k * 0.123)));
    const decay = body / (1 + 0.42 * (k - 1) + (f / 5200) ** 2);
    const side = 0.5 + 0.34 * Math.sin(k * 2.4 + pitch);
    const gains = [Math.sqrt(1 - side), Math.sqrt(side)];
    const phase = r() * 0.6;
    // Two strings a hair apart: a quick bright start, then a slow singing tail.
    ring(out, rate, { hertz: f, level: level * 0.74, decay: decay * 0.36, phase }, gains);
    if (k < 9)
      ring(
        out,
        rate,
        { hertz: f * 1.00042, level: level * 0.36, decay: decay * 1.25, phase },
        gains,
      );
  }
  const top = peak(out);
  for (const c of out) {
    edges(c, rate, 0.007 - 0.003 * hard, 0.5);
    add(c, knock(rate, r, 70, 420, 0.02), top * (0.35 + 0.3 * hard));
    add(c, knock(rate, r, 900, 2600, 0.008), top * 0.05);
  }
  return out;
}

/** Tines in front of a magnetic pickup: sweet when soft, a little bark when hard. */
function epiano(pitch: number, hard: number, rate: number): Samples[] {
  const f0 = hertz(pitch);
  const decay = 2.3 * 2 ** (-(pitch - 52) / 22);
  const out = blank(rate, Math.min(3.4, decay * 3));
  ring([out], rate, { hertz: f0, level: 1, decay });
  ring([out], rate, { hertz: f0 * 6.27, level: 0.05 + 0.09 * hard, decay: 0.14 });
  ring([out], rate, { hertz: f0 * 2.004, level: 0.05, decay: decay * 0.4 });
  const drive = 0.35 + 0.75 * hard;
  const offset = 0.42;
  const field = (x: number) => 1 / (1 + (x * drive + offset) ** 2);
  const tilt = rate / (TWO_PI * f0);
  let before = field(0);
  for (let i = 0; i < out.length; i++) {
    const now = field(out[i]!);
    out[i] = (before - now) * tilt;
    before = now;
  }
  edges(out, rate, 0.003, 0.5);
  return [soften(out, rate, 3800)];
}

interface Bar {
  /** Overtones of a tuned bar or bell: how high, how loud, how long. */
  modes: readonly (readonly [ratio: number, level: number, decay: number])[];
  attack: number;
  mallet: number;
}

const struck =
  ({ modes, attack, mallet }: Bar) =>
  (pitch: number, hard: number, rate: number, r: Rng): Samples[] => {
    const f0 = hertz(pitch);
    const size = 2 ** (-(pitch - 67) / 26);
    const longest = Math.max(...modes.map((m) => m[2]));
    const out = blank(rate, Math.min(3.2, longest * size * 4));
    modes.forEach(([ratio, level, decay], i) =>
      ring([out], rate, {
        hertz: f0 * ratio,
        level: i ? level * (0.5 + hard) : level,
        decay: decay * size,
      }),
    );
    edges(out, rate, attack, 0.4);
    add(out, knock(rate, r, 200, 1400, 0.008), mallet);
    return [out];
  };

/** Karplus-Strong: a burst runs round a loop as long as the string. */
function nylon(pitch: number, hard: number, rate: number, r: Rng): Samples[] {
  const f0 = hertz(pitch);
  const out = blank(rate, 2.6 * 2 ** (-(pitch - 52) / 36));
  // Shorter strings keep more of their brightness. The filter's delay counts too.
  const damp = Math.max(0.2, 0.46 - (pitch - 50) * 0.008);
  const loop = rate / f0 - damp;
  const whole = Math.floor(loop - 0.3);
  const part = loop - whole;
  const allpass = (1 - part) / (1 + part);
  const string = new Float32Array(whole);
  const finger = soften(noise(whole, r), rate, 1500 + 2200 * hard);
  const plucked = Math.round(whole * 0.21);
  let mean = 0;
  for (let i = 0; i < whole; i++) {
    const triangle = i < plucked ? i / plucked : (whole - i) / (whole - plucked);
    string[i] = (triangle - 0.5) * 0.9 + (finger[i]! - finger[(i + plucked) % whole]!) * 0.5;
    mean += string[i]! / whole;
  }
  for (let i = 0; i < whole; i++) string[i]! -= mean;
  const last = 2.2 * 2 ** (-(pitch - 52) / 30);
  const loss = 10 ** (-3 / (f0 * last * 1.6));
  let x1 = 0;
  let a1 = 0;
  let b1 = 0;
  for (let i = 0; i < out.length; i++) {
    const x = string[i % whole]!;
    const smooth = (x * (1 - damp) + x1 * damp) * loss;
    x1 = x;
    const y = allpass * smooth + a1 - allpass * b1;
    a1 = smooth;
    b1 = y;
    string[i % whole] = y;
    out[i] = x;
  }
  // The wooden box adds warmth around two low notes and one middle one.
  const box = [108, 214, 430].map((f) => bandpass(out.slice(), rate, f, 3));
  soften(out, rate, 5600);
  box.forEach((b, i) => add(out, b, [1.1, 0.8, 0.35][i]));
  edges(out, rate, 0.002, 0.25);
  add(out, knock(rate, r, 150, 900, 0.01), 0.12);
  return [out];
}

interface BassTone {
  bright: number;
  body: number;
  bloom: number;
  thump: number;
}

/** A plucked bass string. Overtones bloom just after the pluck, as on a real one. */
const bassString =
  ({ bright, body, bloom, thump }: BassTone) =>
  (pitch: number, hard: number, rate: number, r: Rng): Samples[] => {
    const f0 = hertz(pitch);
    const out = blank(rate, 2.6);
    const decay = body * 2 ** (-(pitch - 36) / 30);
    for (let k = 1; k <= 16; k++) {
      const f = k * f0 * Math.sqrt(1 + 0.00012 * k * k);
      const level =
        (k ** -0.8 * Math.abs(Math.sin(Math.PI * k * 0.21)) + (k === 1 ? 0.12 : 0)) *
        Math.exp(-f / (bright * (0.6 + 0.8 * hard)));
      const d = decay / (1 + 0.55 * (k - 1));
      ring([out], rate, { hertz: f, level, decay: d });
      if (k > 1 && k < 7) ring([out], rate, { hertz: f, level: -level * bloom, decay: 0.05 });
    }
    edges(out, rate, 0.005, 0.2);
    ring([out], rate, { hertz: 92, level: thump, decay: 0.045 });
    add(out, knock(rate, r, 400, 1500, 0.012), thump * 0.5);
    return [out];
  };

/** A pure low note with just enough overtone to be heard on a small speaker. */
function sub(pitch: number, _hard: number, rate: number): Samples[] {
  const f0 = hertz(pitch);
  const out = blank(rate, 4.5);
  [1, 0.34, 0.12, 0.05].forEach((level, i) =>
    ring([out], rate, { hertz: f0 * (i + 1), level, decay: 2.4 / (1 + i * 0.3) }),
  );
  edges(out, rate, 0.06, 0.4);
  return [out];
}

interface Analogue {
  length: number;
  /** Cents between the two oscillators. */
  detune: number;
  /** 0 saw, 1 square. */
  square: number;
  /** Filter: resting cut-off in multiples of the note, how far it opens and for how long. */
  cut: readonly [rest: number, open: number, time: number];
  q: number;
  level(t: number): number;
  vibrato?: number;
}

/** Smooths the corner of a saw so it does not alias. */
function corner(phase: number, step: number): number {
  if (phase < step) {
    const x = phase / step;
    return 2 * x - x * x - 1;
  }
  if (phase > 1 - step) {
    const x = (phase - 1) / step;
    return x * x + 2 * x + 1;
  }
  return 0;
}

/** Two oscillators into a filter that opens and closes: an old analogue synth. */
const analogue =
  (o: Analogue) =>
  (pitch: number, hard: number, rate: number): Samples[] => {
    const f0 = hertz(pitch);
    const out = blank(rate, o.length);
    const filter = new Filter(rate);
    const [rest, open, time] = o.cut;
    // They start together and one is quieter, or they would cancel out as they drift.
    const phases = [0, 0.05];
    const levels = [0.68, 0.32];
    const steps = [f0 / rate, (f0 * 2 ** (o.detune / 1200)) / rate];
    let cut = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      const wave = o.vibrato
        ? 1 + o.vibrato * Math.min(1, Math.max(0, t - 0.35) * 2) * Math.sin(TWO_PI * 5.1 * t)
        : 1;
      let x = 0;
      for (let v = 0; v < 2; v++) {
        const step = steps[v]! * wave;
        const p = (phases[v] = (phases[v]! + step) % 1);
        const saw = 2 * p - 1 - corner(p, step);
        const q = (p + 0.5) % 1;
        const square = saw - (2 * q - 1 - corner(q, step));
        x += levels[v]! * (saw * (1 - o.square) + square * o.square);
      }
      if (i % 16 === 0)
        cut = Math.min(6500, f0 * (rest + open * (0.6 + 0.6 * hard) * Math.exp(-t / time)));
      out[i] = filter.step(x, cut, o.q) * o.level(t);
    }
    edges(out, rate, 0.004, 0.1);
    return [out];
  };

/** A breathy wooden flute with a vibrato that comes in late. */
function flute(pitch: number, hard: number, rate: number, r: Rng): Samples[] {
  const f0 = hertz(pitch);
  const out = blank(rate, 3.4);
  const air = bandpass(noise(out.length, r), rate, f0 * 2, 1.6);
  // One turn of the wave, drawn once and then read at any speed.
  const turn = new Float32Array(2048);
  [1, 0.3 + 0.12 * hard, 0.13, 0.05, 0.02].forEach((level, k) => {
    for (let i = 0; i < turn.length; i++)
      turn[i]! += level * Math.sin((TWO_PI * i * (k + 1)) / turn.length);
  });
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const depth = Math.min(1, Math.max(0, t - 0.3) * 1.6);
    const wave = Math.sin(TWO_PI * 4.7 * t);
    const step = (f0 / rate) * (1 + 0.0042 * depth * wave - 0.012 * Math.exp(-t / 0.03));
    phase = (phase + step) % 1;
    const x = turn[Math.floor(phase * turn.length)]!;
    const speak = 1 - Math.exp(-t / 0.035);
    const breath = air[i]! * (0.1 + 0.35 * Math.exp(-t / 0.05));
    out[i] = (x * (1 + 0.1 * depth * wave) + breath) * speak * (0.86 + 0.14 * Math.exp(-t / 0.5));
  }
  edges(out, rate, 0.012, 0.3);
  return [soften(out, rate, 4200)];
}

interface PadTone {
  /** Width of each overtone in cents: more is thicker and blurrier. */
  width: number;
  level(hertz: number, k: number): number;
}

/**
 * A pad that repeats without a seam. Every overtone is a cloud of random phases,
 * which is what a large ensemble sounds like, turned into sound in one step. The
 * two halves of the transform give two unrelated channels for a wide picture.
 */
const pad =
  ({ width, level }: PadTone) =>
  (pitch: number, _hard: number, rate: number, r: Rng): Samples[] => {
    const n = 65536;
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    const f0 = hertz(pitch);
    for (let k = 1; k * f0 < rate * 0.4 && k < 40; k++) {
      const f = k * f0;
      const strength = level(f, k);
      if (strength < 1e-4) continue;
      const spread = Math.max(1.2, ((f * (2 ** (width / 1200) - 1)) / rate) * n);
      const middle = (f / rate) * n;
      const from = Math.max(1, Math.floor(middle - spread * 3));
      for (let bin = from; bin <= middle + spread * 3 && bin < n / 2; bin++) {
        const x = (bin - middle) / spread;
        const size = (strength * Math.exp(-x * x)) / Math.sqrt(spread);
        const p = r() * TWO_PI;
        const q = r() * TWO_PI;
        const [ar, ai] = [size * Math.cos(p), size * Math.sin(p)];
        const [br, bi] = [size * Math.cos(q), size * Math.sin(q)];
        re[bin]! += ar - bi;
        im[bin]! += ai + br;
        re[n - bin]! += ar + bi;
        im[n - bin]! += br - ai;
      }
    }
    inverseFourier(re, im);
    return [Float32Array.from(re), Float32Array.from(im)];
  };

/** Fuller around one frequency, like a mouth or a wooden box. */
const formant = (f: number, centre: number, width: number) =>
  Math.exp(-(((f - centre) / width) ** 2));

type Piece = keyof typeof DRUM;

function membrane(rate: number, from: number, to: number, fall: number, decay: number): Samples {
  const out = blank(rate, decay * 5);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    phase += (TWO_PI * (to + (from - to) * Math.exp(-t / fall))) / rate;
    out[i] = Math.sin(phase) * Math.exp(-t / decay);
  }
  edges(out, rate, 0.0015, 0.05);
  return out;
}

/** Noise between two frequencies with a drawn shape. */
function hiss(
  rate: number,
  r: Rng,
  low: number,
  high: number,
  length: number,
  level: (t: number) => number,
) {
  const x = noise(seconds(rate, length), r);
  thin(thin(x, rate, low), rate, low);
  soften(soften(x, rate, high), rate, high);
  return shape(x, rate, level);
}

/** The clash of overtones in a cymbal. */
function metal(
  rate: number,
  r: Rng,
  base: number,
  count: number,
  length: number,
  decay: number,
): Samples {
  const out = blank(rate, length);
  for (let i = 0; i < count; i++)
    ring([out], rate, {
      hertz: base * (1 + i * 0.37 + r() * 0.3),
      level: 0.5 + r() * 0.5,
      decay: decay * (0.5 + r() * 0.7),
      phase: r() * TWO_PI,
    });
  return out;
}

const falling = (decay: number) => (t: number) => Math.min(1, t / 0.001) * Math.exp(-t / decay);
const hump = (length: number, lean: number) => (t: number) =>
  Math.sin(Math.PI * Math.min(1, t / length) ** lean) ** 2;

const PIECES: Record<Piece, { level: number; make(rate: number, r: Rng): Samples }> = {
  kick: {
    level: 0.8,
    make(rate, r) {
      const out = membrane(rate, 210, 56, 0.026, 0.115);
      // The beater, so the kick is still there on a phone speaker.
      add(out, membrane(rate, 420, 190, 0.012, 0.022), 0.4);
      add(out, knock(rate, r, 300, 1600, 0.005), 0.9);
      return out;
    },
  },
  rim: {
    level: 0.62,
    make(rate, r) {
      const out = blank(rate, 0.16);
      ring([out], rate, { hertz: 505 + r() * 8, level: 0.8, decay: 0.02 });
      ring([out], rate, { hertz: 1320, level: 0.55, decay: 0.012 });
      ring([out], rate, { hertz: 1985, level: 0.3, decay: 0.009 });
      add(out, knock(rate, r, 500, 2500, 0.004), 0.5);
      edges(out, rate, 0.0008, 0.03);
      return out;
    },
  },
  snare: {
    level: 0.8,
    make(rate, r) {
      const out = hiss(rate, r, 700, 4200, 0.42, falling(0.075));
      scale([out], 1.9);
      ring([out], rate, { hertz: 192, level: 0.55, decay: 0.06 });
      ring([out], rate, { hertz: 318, level: 0.28, decay: 0.035 });
      return out;
    },
  },
  clap: {
    level: 0.72,
    make: (rate, r) =>
      hiss(rate, r, 700, 3600, 0.4, (t) => {
        const early = [0, 0.011, 0.023].reduce(
          (s, at) => s + (t >= at ? Math.exp(-(t - at) / 0.005) : 0),
          0,
        );
        return early * 0.5 + (t > 0.03 ? Math.exp(-(t - 0.03) / 0.07) : 0);
      }),
  },
  brush: {
    level: 0.6,
    make(rate, r) {
      const out = hiss(rate, r, 900, 5200, 0.3, falling(0.05));
      ring([out], rate, { hertz: 205, level: 0.12, decay: 0.05 });
      return out;
    },
  },
  sweep: {
    level: 0.2,
    make: (rate, r) => hiss(rate, r, 1200, 4600, 0.42, hump(0.42, 0.8)),
  },
  hat: {
    level: 0.6,
    make(rate, r) {
      const out = hiss(rate, r, 4300, 8500, 0.14, falling(0.024));
      add(out, metal(rate, r, 5200, 7, 0.14, 0.02), 0.035);
      return out;
    },
  },
  open: {
    level: 0.5,
    make(rate, r) {
      const out = hiss(rate, r, 4200, 8500, 0.6, falling(0.12));
      add(out, metal(rate, r, 5000, 8, 0.6, 0.1), 0.035);
      return out;
    },
  },
  ride: {
    level: 0.45,
    make(rate, r) {
      const out = metal(rate, r, 3100, 14, 1.4, 0.3);
      scale([out], 0.05);
      add(out, hiss(rate, r, 4600, 9000, 1.4, falling(0.09)), 0.6);
      return out;
    },
  },
  swell: {
    level: 0.4,
    make: (rate, r) =>
      hiss(rate, r, 2600, 8500, SWELL_PEAK + 1.4, (t) =>
        t < SWELL_PEAK ? (t / SWELL_PEAK) ** 3 : Math.exp(-(t - SWELL_PEAK) / 0.38),
      ),
  },
  snap: {
    level: 0.6,
    make(rate, r) {
      const out = bandpass(noise(seconds(rate, 0.2), r), rate, 1750, 2.2);
      shape(
        out,
        rate,
        (t) => 0.5 * falling(0.004)(t) + (t > 0.012 ? falling(0.022)(t - 0.012) : 0),
      );
      return out;
    },
  },
  shaker: {
    level: 0.6,
    make: (rate, r) => hiss(rate, r, 3600, 8000, 0.13, hump(0.12, 0.62)),
  },
};

const pieceOf = Object.fromEntries(
  Object.entries(DRUM).map(([name, pitch]) => [pitch, name]),
) as Record<number, Piece>;

function kit(pitch: number, _hard: number, rate: number, r: Rng): Samples[] {
  const piece = PIECES[pieceOf[pitch]!];
  const out = piece.make(rate, r);
  scale([out], piece.level / peak([out]));
  edges(out, rate, 0, 0.02);
  return [out];
}

export const instruments: Record<InstrumentId, Instrument> = {
  piano: { rate: 24000, step: 3, layers: [0.35, 0.8], release: 0.22, render: piano },
  epiano: { rate: 24000, step: 3, layers: [0.3, 0.75], release: 0.12, render: epiano },
  vibes: {
    rate: 32000,
    step: 4,
    layers: [0.6],
    release: 0.32,
    render: struck({
      modes: [
        [1, 1, 1.5],
        [2, 0.07, 0.7],
        [3.98, 0.16, 0.42],
        [9.9, 0.05, 0.08],
      ],
      attack: 0.003,
      mallet: 0.1,
    }),
  },
  marimba: {
    rate: 32000,
    step: 4,
    layers: [0.6],
    release: 0.3,
    render: struck({
      modes: [
        [1, 1, 0.34],
        [2, 0.09, 0.2],
        [3.93, 0.24, 0.08],
        [9.4, 0.07, 0.025],
      ],
      attack: 0.002,
      mallet: 0.22,
    }),
  },
  glass: {
    rate: 32000,
    step: 4,
    layers: [0.5],
    release: 0.7,
    render: struck({
      modes: [
        [1, 1, 1.3],
        [2.003, 0.28, 0.8],
        [3.01, 0.1, 0.4],
        [5.43, 0.05, 0.16],
      ],
      attack: 0.006,
      mallet: 0.03,
    }),
  },
  nylon: { rate: 32000, step: 3, layers: [0.5], release: 0.12, render: nylon },
  upright: {
    rate: 24000,
    step: 3,
    layers: [0.6],
    release: 0.09,
    render: bassString({ bright: 900, body: 0.85, bloom: 0.7, thump: 0.24 }),
  },
  round: {
    rate: 24000,
    step: 3,
    layers: [0.6],
    release: 0.07,
    render: bassString({ bright: 620, body: 1.1, bloom: 0.4, thump: 0.1 }),
  },
  sub: { rate: 24000, step: 5, layers: [0.6], release: 0.5, render: sub },
  synthBass: {
    rate: 24000,
    step: 4,
    layers: [0.6],
    release: 0.06,
    render: analogue({
      length: 1.6,
      detune: 5,
      square: 0.45,
      cut: [2.2, 7, 0.11],
      q: 0.8,
      level: (t) => Math.exp(-t / 1.1),
    }),
  },
  pluck: {
    rate: 32000,
    step: 4,
    layers: [0.5],
    release: 0.14,
    render: analogue({
      length: 1.3,
      detune: 9,
      square: 0.35,
      cut: [1.1, 5, 0.09],
      q: 0.9,
      level: (t) => Math.exp(-t / 0.32),
    }),
  },
  lead: {
    rate: 32000,
    step: 4,
    layers: [0.5],
    release: 0.16,
    render: analogue({
      length: 3.2,
      detune: 8,
      square: 0.6,
      cut: [2.4, 2.2, 0.35],
      q: 0.75,
      level: (t) => (1 - Math.exp(-t / 0.02)) * (0.72 + 0.28 * Math.exp(-t / 0.4)),
      vibrato: 0.0045,
    }),
  },
  flute: { rate: 32000, step: 4, layers: [0.5], release: 0.09, render: flute },
  warmPad: {
    rate: 24000,
    step: 5,
    layers: [0.5],
    release: 0.7,
    swell: 0.6,
    render: pad({ width: 26, level: (f, k) => (k ** -1.05 * 1) / (1 + (f / 950) ** 3) }),
  },
  airPad: {
    rate: 24000,
    step: 5,
    layers: [0.5],
    release: 1.4,
    swell: 1.3,
    render: pad({
      width: 38,
      level: (f, k) =>
        (k === 1 ? 0.6 : 0) +
        k ** -0.7 *
          (formant(f, 420, 260) + 0.4 * formant(f, 880, 260) + 0.07 * formant(f, 2600, 700)),
    }),
  },
  kit: { rate: 44100, step: 0, layers: [0.6], takes: 3, release: 0, render: kit },
};

/** Loudness every tuned note is brought to, so no key sticks out. */
const LEVEL = 0.13;

/** The finished samples for one recorded note. */
export function record(id: InstrumentId, pitch: number, layer: number, take: number): Samples[] {
  const i = instruments[id];
  const random = rng(seedOf(pitch, layer, take, id.length * 31 + id.charCodeAt(0)));
  const channels = i.render(pitch, i.layers[layer]!, i.rate, random);
  if (id === 'kit') return channels;
  scale(channels, LEVEL / presence(channels, i.rate));
  const top = peak(channels);
  if (top > 1) scale(channels, 1 / top);
  return i.swell ? channels : trimTail(channels);
}
