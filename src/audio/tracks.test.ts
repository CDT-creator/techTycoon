import { describe, expect, it } from 'vitest';
import { instruments } from './instruments';
import { Arranger, chordIndex, type Feel, type Note, type Track } from './score';
import { barLengths, type Chord, chordScale, midi, phrase, progression } from './theory';
import { tracks } from './tracks';

const FEELS: Feel[] = ['design', 'calm', 'hush', 'lift'];
const pitched = (t: Track, n: Note) => t.parts[n.part]!.instrument !== 'kit';

/** Every bar of one and a half times round the form, for two seeds, in every mood. */
function* everyBar(t: Track) {
  for (const seed of [1, 2]) {
    const a = new Arranger(t, seed);
    for (const feel of FEELS)
      for (let index = 0; index < a.formLength * 1.5; index++) {
        const { section, step } = a.place(index);
        const chords = progression(t.sections[section]!.chords, t.beats)[step]!;
        yield {
          a,
          index,
          feel,
          chords,
          notes: a.bar(index, feel, feel === 'hush'),
          name: `${feel} ${index}`,
        };
      }
  }
}

/** The chord sounding at a time, which may fall in the next bar. */
function harmony(t: Track, a: Arranger, index: number, at: number): Chord {
  const over = at >= t.beats;
  const { section, step } = a.place(over ? index + 1 : index);
  const bar = progression(t.sections[section]!.chords, t.beats)[step]!;
  return bar[chordIndex(bar, over ? at - t.beats : at)]!.chord;
}

const fits = (t: Track, c: Chord, pc: number) =>
  c.bass === pc || c.tones.includes(pc) || chordScale(t.key, c).includes(pc);

describe.each(tracks.map((t) => [t.id, t] as const))('%s', (_, t) => {
  it('is written out in full', () => {
    for (const s of Object.values(t.sections)) {
      const bars = progression(s.chords, t.beats).length;
      expect(bars % 4).toBe(0);
      for (const tune of s.tunes) {
        expect(phrase(tune)).toHaveLength(bars);
        expect(barLengths(tune).filter((l) => Math.abs(l - t.beats) > 1e-9)).toEqual([]);
      }
    }
    for (const name of [...t.intro, ...t.loop]) expect(t.sections).toHaveProperty(name);
    for (const p of Object.values(t.parts)) expect(instruments).toHaveProperty(p.instrument);
  });

  it('has tunes that sing: no wild leaps, a sensible range, room to breathe', () => {
    for (const { tunes } of Object.values(t.sections))
      for (const text of tunes) {
        const notes = phrase(text).flat();
        const pitches = notes.map((n) => n.pitch);
        expect(Math.min(...pitches)).toBeGreaterThanOrEqual(midi('E4'));
        expect(Math.max(...pitches)).toBeLessThanOrEqual(midi('C6'));
        const leaps = pitches.slice(1).map((p, i) => Math.abs(p - pitches[i]!));
        expect(Math.max(...leaps)).toBeLessThan(12);
        // Rests and held notes together take up part of every tune.
        const busy = notes.reduce((sum, n) => sum + Math.min(n.length, 1.5), 0);
        expect(busy / (phrase(text).length * t.beats)).toBeLessThan(0.95);
      }
  });

  it('keeps every written note inside its chord scale', () => {
    const wrong: string[] = [];
    for (const { chords, tunes } of Object.values(t.sections)) {
      const bars = progression(chords, t.beats);
      for (const text of tunes)
        phrase(text).forEach((notes, i) => {
          for (const n of notes) {
            const c = bars[i]![chordIndex(bars[i]!, n.at)]!.chord;
            if (!chordScale(t.key, c).includes(n.pitch % 12))
              wrong.push(`${n.pitch} on ${c.symbol}, bar ${i + 1}`);
          }
        });
    }
    expect(wrong).toEqual([]);
  });

  it('plays only notes that suit the harmony, in every mood', () => {
    const wrong: string[] = [];
    for (const { a, index, notes, name } of everyBar(t))
      for (const n of notes.filter((x) => pitched(t, x))) {
        const pc = n.pitch % 12;
        // Notes just before a change may already belong to the next chord.
        if ([0, 0.55].some((early) => fits(t, harmony(t, a, index, n.at + early), pc))) continue;
        // The bass may lean into the next root from a step away.
        const away = (pc - harmony(t, a, index, n.at + 1).bass + 12) % 12;
        if (n.part === 'bass' && n.length < 1 && [1, 2, 10, 11].includes(away)) continue;
        wrong.push(`${name}: ${n.part} ${n.pitch}`);
      }
    expect(wrong).toEqual([]);
  });

  it('has no harsh pairs of long notes', () => {
    const harsh: string[] = [];
    for (const { notes, chords, name } of everyBar(t)) {
      // A flat ninth is meant to bite.
      if (chords.some((c) => c.chord.tones.includes((c.chord.root + 1) % 12))) continue;
      const long = notes.filter((n) => pitched(t, n) && n.length >= 0.95);
      for (const a of long)
        for (const b of long) {
          const shared = Math.min(a.at + a.length, b.at + b.length) - Math.max(a.at, b.at);
          if (b.pitch - a.pitch === 13 && shared >= 0.75)
            harsh.push(`${name}: ${a.part} ${a.pitch} under ${b.part} ${b.pitch}`);
        }
    }
    expect(harsh).toEqual([]);
  });

  it('stays in the range of its instruments and on the beat', () => {
    const wrong: string[] = [];
    for (const { notes, name } of everyBar(t)) {
      if (notes.length < 2 || notes.length > 90) wrong.push(`${name}: ${notes.length} notes`);
      for (const n of notes) {
        const [low, high] = ['bass', 'low'].includes(n.part) ? [33, 60] : [34, 103];
        const ok =
          n.velocity > 0.05 &&
          n.velocity <= 1 &&
          n.length > 0 &&
          n.at >= 0 &&
          n.at <= t.beats &&
          (t.swing || Math.abs(((n.at * 4 + 0.5) % 1) - 0.5) < 1e-6) &&
          (!pitched(t, n) || (n.pitch >= low! && n.pitch <= high!));
        if (!ok) wrong.push(`${name}: ${JSON.stringify(n)}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('puts the drums away for a hush and for calm', () => {
    const drums = Object.keys(t.parts).filter((p) => t.parts[p]!.hushed);
    for (const { feel, notes } of everyBar(t))
      if (feel === 'hush' || feel === 'calm')
        expect(notes.some((n) => drums.includes(n.part))).toBe(false);
  });

  it('is the same for the same seed, and changes when a section comes back', () => {
    const a = new Arranger(t, 5);
    const bars = (from: number, by = a) =>
      Array.from({ length: 8 }, (_, i) => by.bar(from + i).map((n) => [n.part, n.at, n.pitch]));
    expect(bars(8)).toEqual(bars(8, new Arranger(t, 5)));
    expect(bars(8)).not.toEqual(bars(8, new Arranger(t, 6)));
    const starts = Array.from({ length: a.formLength }, (_, i) => i).filter((i) => {
      const { section, step } = a.place(i);
      return section === 'a' && step === 0;
    });
    expect(bars(starts[0]!)).not.toEqual(bars(starts[2]!));
  });
});

it('gives every track its own name and speed', () => {
  expect(tracks.length).toBeGreaterThanOrEqual(5);
  expect(new Set(tracks.map((t) => t.id)).size).toBe(tracks.length);
  expect(new Set(tracks.map((t) => t.bpm)).size).toBe(tracks.length);
});
