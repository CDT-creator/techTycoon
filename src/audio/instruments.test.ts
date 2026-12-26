import { describe, expect, it } from 'vitest';
import { peak, type Samples } from './dsp';
import { renderEffect, soundNames } from './effects';
import { instruments, record } from './instruments';
import { DRUM, type InstrumentId } from './score';
import { hertz } from './theory';

/** Strength of one frequency in the first half second after the attack. */
function strength(x: Samples, rate: number, f: number): number {
  const from = Math.round(rate * 0.03);
  const n = Math.min(x.length - from, Math.round(rate * 0.5));
  let re = 0;
  let im = 0;
  for (let i = 0; i < n; i++) {
    const v = x[from + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    re += v * Math.cos((2 * Math.PI * f * i) / rate);
    im += v * Math.sin((2 * Math.PI * f * i) / rate);
  }
  return Math.hypot(re, im);
}

const sound = (x: Samples[]) => {
  expect(x.every((c) => c.every(Number.isFinite))).toBe(true);
  expect(peak(x)).toBeGreaterThan(0.02);
  expect(peak(x)).toBeLessThanOrEqual(1);
};

const PADS: InstrumentId[] = ['warmPad', 'airPad'];
const tuned = (Object.keys(instruments) as InstrumentId[]).filter((id) => id !== 'kit');
const BASSES: InstrumentId[] = ['upright', 'round', 'sub', 'synthBass'];

describe('instruments', () => {
  it.each(tuned)('%s is in tune and at a sensible level', (id) => {
    const { rate, step } = instruments[id];
    const pitch = (BASSES.includes(id) ? 45 : 69) - ((BASSES.includes(id) ? 45 : 69) % step);
    const x = record(id, pitch, 0, 0);
    sound(x);
    if (PADS.includes(id)) return;
    const at = (cents: number) => strength(x[0]!, rate, hertz(pitch) * 2 ** (cents / 1200));
    // The true pitch is stronger than a fifth of a semitone either side.
    expect(at(0)).toBeGreaterThan(at(20));
    expect(at(0)).toBeGreaterThan(at(-20));
  });

  it('fades every note to silence', () => {
    for (const id of tuned.filter((x) => !PADS.includes(x)))
      expect(Math.abs(record(id, 60, 0, 0)[0]!.at(-1)!)).toBeLessThan(0.002);
  });

  it('makes pads that repeat without a click', () => {
    for (const id of PADS)
      for (const c of record(id, 60, 0, 0)) {
        const usual = Math.max(...c.slice(0, 4000).map((v, i) => Math.abs(v - (c[i - 1] ?? v))));
        expect(Math.abs(c[0]! - c.at(-1)!)).toBeLessThan(usual * 1.5);
      }
  });

  it('has every drum, with takes that differ', () => {
    for (const pitch of Object.values(DRUM)) sound(record('kit', pitch, 0, 0));
    expect(record('kit', DRUM.hat, 0, 0)).not.toEqual(record('kit', DRUM.hat, 0, 1));
    expect(record('kit', DRUM.hat, 0, 1)).toEqual(record('kit', DRUM.hat, 0, 1));
  });
});

describe('interface sounds', () => {
  it.each(soundNames)('%s is quiet and ends cleanly', (name) => {
    const x = renderEffect(name);
    expect(peak([x])).toBeLessThanOrEqual(0.25);
    expect(peak([x])).toBeGreaterThan(0.02);
    expect(Math.abs(x[0]!)).toBeLessThan(0.002);
    expect(Math.abs(x.at(-1)!)).toBeLessThan(0.002);
  });
});
