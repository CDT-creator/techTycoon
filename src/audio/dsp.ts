/** Small signal tools for making sounds as plain lists of samples. */
import type { Rng } from './theory';

export type Samples = Float32Array<ArrayBuffer>;

export const seconds = (rate: number, s: number) => Math.max(1, Math.round(rate * s));

export interface Partial {
  hertz: number;
  level: number;
  /** Seconds to fall to about a third. */
  decay: number;
  phase?: number;
}

/**
 * Adds a sine that dies away, the building block of everything struck or plucked.
 * Each sample costs two multiplications, and it stops once it is too quiet to hear.
 */
export function ring(
  out: readonly Samples[],
  rate: number,
  p: Partial,
  gains: readonly number[] = [1, 1],
) {
  if (p.hertz > rate * 0.45 || p.level === 0) return;
  const w = (2 * Math.PI * p.hertz) / rate;
  const r = Math.exp(-1 / (rate * p.decay));
  const a = 2 * r * Math.cos(w);
  const b = -r * r;
  const phase = p.phase ?? 0;
  let y1 = Math.sin(phase - w) / r;
  let y2 = Math.sin(phase - 2 * w) / (r * r);
  const audible = Math.log(Math.max(Math.abs(p.level) / 4e-4, 1));
  const [left, right] = out;
  const n = Math.min(left!.length, Math.ceil(rate * p.decay * audible));
  const gl = p.level * gains[0]!;
  const gr = p.level * (gains[1] ?? 1);
  for (let i = 0; i < n; i++) {
    const y = a * y1 + b * y2;
    y2 = y1;
    y1 = y;
    left![i]! += y * gl;
    if (right) right[i]! += y * gr;
  }
}

export function noise(length: number, r: Rng): Samples {
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) out[i] = r() * 2 - 1;
  return out;
}

/** Gentle low cut or high cut, 6 dB for each octave. */
export function soften(x: Samples, rate: number, hertz: number): Samples {
  const k = 1 - Math.exp((-2 * Math.PI * hertz) / rate);
  let y = 0;
  for (let i = 0; i < x.length; i++) x[i] = y += (x[i]! - y) * k;
  return x;
}
export function thin(x: Samples, rate: number, hertz: number): Samples {
  const k = 1 - Math.exp((-2 * Math.PI * hertz) / rate);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    y += (x[i]! - y) * k;
    x[i] = x[i]! - y;
  }
  return x;
}

/** State-variable filter whose cut-off can move every sample. */
export class Filter {
  low = 0;
  band = 0;
  private hertz = 0;
  private g = 0;
  constructor(private rate: number) {}
  /** `q` around 0.7 is smooth, higher rings. Returns the low-pass output. */
  step(x: number, hertz: number, q = 0.7): number {
    if (hertz !== this.hertz) {
      this.hertz = hertz;
      this.g = Math.tan(Math.PI * Math.min(hertz / this.rate, 0.45));
    }
    const { g } = this;
    const k = 1 / q;
    const h = (x - this.low - (g + k) * this.band) / (1 + g * (g + k));
    const band = g * h + this.band;
    this.band = g * h + band;
    const low = g * band + this.low;
    this.low = g * band + low;
    return low;
  }
}

/** Keeps a band around a frequency. */
export function bandpass(x: Samples, rate: number, hertz: number, q: number): Samples {
  const f = new Filter(rate);
  for (let i = 0; i < x.length; i++) {
    f.step(x[i]!, hertz, q);
    x[i] = f.band / q;
  }
  return x;
}

/** Multiplies by a shape given in seconds. */
export function shape(x: Samples, rate: number, level: (t: number) => number): Samples {
  for (let i = 0; i < x.length; i++) x[i]! *= level(i / rate);
  return x;
}

export function add(out: Samples, x: Samples, gain = 1, at = 0) {
  const n = Math.min(x.length, out.length - at);
  for (let i = 0; i < n; i++) out[at + i]! += x[i]! * gain;
}

/** Soft start and end, so nothing clicks. */
export function edges(x: Samples, rate: number, start: number, end: number) {
  const a = seconds(rate, start);
  const b = Math.min(seconds(rate, end), x.length);
  for (let i = 0; i < a && i < x.length; i++) x[i]! *= 0.5 - 0.5 * Math.cos((Math.PI * i) / a);
  for (let i = 0; i < b; i++) x[x.length - 1 - i]! *= 0.5 - 0.5 * Math.cos((Math.PI * i) / b);
}

export function peak(channels: readonly Samples[]): number {
  let p = 0;
  for (const c of channels) for (const v of c) p = Math.max(p, Math.abs(v));
  return p;
}

/** How loud the first part of a sound seems: deep bass counts for less. */
export function presence(channels: readonly Samples[], rate: number, length = 0.4): number {
  let sum = 0;
  let count = 0;
  for (const c of channels) {
    const x = thin(c.slice(0, seconds(rate, length)), rate, 90);
    for (const v of x) sum += v * v;
    count += x.length;
  }
  return Math.sqrt(sum / count);
}

export function scale(channels: readonly Samples[], gain: number) {
  for (const c of channels) for (let i = 0; i < c.length; i++) c[i]! *= gain;
}

/** Cuts the quiet tail off, to save memory. */
export function trimTail(channels: Samples[], floor = 0.001): Samples[] {
  const limit = peak(channels) * floor;
  let end = 0;
  for (const c of channels)
    for (let i = c.length - 1; i > end; i--)
      if (Math.abs(c[i]!) > limit) {
        end = i;
        break;
      }
  return channels.map((c) => c.slice(0, end + 1));
}

/** In-place inverse Fourier transform; the length must be a power of two. */
export function inverseFourier(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const step = (2 * Math.PI) / size;
    const wr = Math.cos(step);
    const wi = Math.sin(step);
    for (let start = 0; start < n; start += size) {
      let cr = 1;
      let ci = 0;
      for (let k = start; k < start + half; k++) {
        const m = k + half;
        const tr = re[m]! * cr - im[m]! * ci;
        const ti = re[m]! * ci + im[m]! * cr;
        re[m] = re[k]! - tr;
        im[m] = im[k]! - ti;
        re[k]! += tr;
        im[k]! += ti;
        const next = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = next;
      }
    }
  }
}
