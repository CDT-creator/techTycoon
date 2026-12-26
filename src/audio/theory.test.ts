import { describe, expect, it } from 'vitest';
import {
  barLengths,
  chord,
  chordScale,
  clearOf,
  grid,
  majorKey,
  midi,
  phrase,
  progression,
  rng,
  seedOf,
  stepBy,
  swing,
  vary,
  voiceLead,
} from './theory';

const names = (pitches: number[]) => pitches.map((p) => p % 12);

describe('notes and chords', () => {
  it('reads note names', () => {
    expect([midi('C4'), midi('A4'), midi('Eb4'), midi('F#5'), midi('B-1')]).toEqual([
      60, 69, 63, 78, 11,
    ]);
    expect(() => midi('H4')).toThrow();
  });

  it('spells chords, with the third and seventh first', () => {
    expect(chord('Abmaj9')).toMatchObject({ root: 8, bass: 8, tones: [0, 7, 10, 3, 8] });
    expect(chord('Db/F')).toMatchObject({ root: 1, bass: 5 });
    expect(() => chord('Cwhat')).toThrow();
  });

  it('shares a bar between its chords', () => {
    const [first, second] = progression('Gm7 C7b9 | Fm9', 4);
    expect(first!.map((c) => [c.at, c.length])).toEqual([
      [0, 2],
      [2, 2],
    ]);
    expect(second!.map((c) => [c.at, c.length])).toEqual([[0, 4]]);
  });

  it('bends the key around borrowed chords', () => {
    const scale = chordScale(majorKey('Eb'), chord('C7b9'));
    expect(scale).toEqual([0, 1, 4, 7, 8, 10]);
    // Nothing is left a semitone from the borrowed third and ninth except the root.
    expect(scale).not.toContain(3);
    expect(scale).not.toContain(5);
  });
});

describe('voice leading', () => {
  const range = { low: 52, high: 72, size: 4 };
  const bars = progression('Dm9 | G13 | Cmaj9 | A7b9 | Dm9 | G13 | Cmaj9 | Cmaj9', 4);
  const voicings = voiceLead(bars, range).map((b) => b[0]!);

  it('keeps every chord whole and in range', () => {
    voicings.forEach((v, i) => {
      expect(v).toHaveLength(4);
      expect(Math.min(...v)).toBeGreaterThanOrEqual(range.low);
      expect(Math.max(...v)).toBeLessThanOrEqual(range.high);
      const { tones } = bars[i]![0]!.chord;
      expect(new Set(names(v))).toEqual(new Set(tones.slice(0, 4)));
    });
  });

  it('moves each voice by small steps', () => {
    for (let i = 1; i < voicings.length; i++)
      voicings[i]!.forEach((p, voice) => {
        expect(Math.abs(p - voicings[i - 1]![voice]!)).toBeLessThanOrEqual(4);
      });
  });

  it('drops chord notes that grind against a held tune', () => {
    const held = [{ at: 0, length: 2, pitch: 68, velocity: 0.6 }];
    expect(clearOf([55, 60, 63, 67], held)).toEqual([60, 63]);
    expect(clearOf([55, 60, 63, 67], [{ ...held[0]!, length: 0.5 }])).toHaveLength(4);
  });
});

describe('written tunes', () => {
  it('reads notes, rests, holds and accents', () => {
    const [a, b] = phrase('-/1 C5/2 E5/1! | =/2 D5/2?');
    expect(a).toEqual([
      { at: 1, length: 2, pitch: 72, velocity: 0.64 },
      { at: 3, length: 3, pitch: 76, velocity: 0.85 },
    ]);
    expect(b).toEqual([{ at: 2, length: 2, pitch: 74, velocity: 0.4 }]);
    expect(barLengths('-/1 C5/2 E5/1! | =/2 D5/2?')).toEqual([4, 4]);
  });

  it('varies a tune without losing its first note or leaving the scale', () => {
    const [tune] = phrase('C5/1 E5/.5 G5/.5 C5/2');
    const scale = majorKey('C');
    let changed = 0;
    for (let seed = 0; seed < 200; seed++) {
      const played = vary(tune!, { random: rng(seed), scaleAt: () => scale, amount: 0.8 });
      expect(played[0]).toMatchObject({ at: 0, pitch: 72 });
      for (const n of played) {
        expect(scale).toContain(n.pitch % 12);
        expect(n.length).toBeGreaterThan(0);
        expect(n.at + n.length).toBeLessThanOrEqual(4);
      }
      if (JSON.stringify(played) !== JSON.stringify(tune)) changed++;
    }
    expect(changed).toBeGreaterThan(80);
    expect(changed).toBeLessThan(200);
  });

  it('steps through a scale', () => {
    expect(stepBy(60, 1, majorKey('C'))).toBe(62);
    expect(stepBy(60, -1, majorKey('C'))).toBe(59);
    expect(stepBy(64, 2, majorKey('C'))).toBe(67);
  });
});

describe('rhythm', () => {
  it('reads drum patterns', () => {
    expect(grid('X-o- .---')).toEqual([
      { at: 0, velocity: 0.95 },
      { at: 0.5, velocity: 0.5 },
      { at: 1, velocity: 0.28 },
    ]);
  });

  it('swings only the notes between the beats', () => {
    expect(swing(1, 0.25, 0.6)).toBeCloseTo(1);
    expect(swing(1.5, 0.25, 0.6)).toBeCloseTo(1.5);
    expect(swing(1.25, 0.25, 0.6)).toBeCloseTo(1.3);
    expect(swing(1.25, 0.25, 0.5)).toBeCloseTo(1.25);
  });

  it('repeats itself for the same seed only', () => {
    const take = (seed: number) => {
      const r = rng(seed);
      return Array.from({ length: 5 }, () => r());
    };
    expect(take(4)).toEqual(take(4));
    expect(take(4)).not.toEqual(take(5));
    expect(seedOf(1, 2)).not.toBe(seedOf(2, 1));
  });
});
