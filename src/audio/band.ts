/** Ways of playing: chords, tunes, basses and drums that tracks put together. */
import { type Bar, chordIndex, DRUM, type Note, SWELL_PEAK } from './score';
import { chance, choose, closeTo, grid, nearest, type Rng, stepBy, type Tone } from './theory';

/** When to play, for how long and how hard. */
export type Stroke = readonly [at: number, length: number, velocity: number];

/** Gives a list of tones to a part. */
export const put = (part: string, tones: readonly Tone[], gain = 1): Note[] =>
  tones.map((t) => ({ ...t, part, velocity: t.velocity * gain, late: 0 }));

/** The chord sounding at a time, or the next one when it is played early. */
function chordNear(b: Bar, at: number, early: number): { notes: number[]; end: number } {
  const t = at + early;
  if (t >= b.beats - 1e-6) return { notes: b.nextVoicing, end: b.beats + b.next.length };
  const i = chordIndex(b.chords, t);
  const c = b.chords[i]!;
  return { notes: b.voicings[i]!, end: c.at + c.length };
}

interface CompOptions {
  gain?: number;
  /** Seconds between the notes of a chord, bottom to top. */
  strum?: number;
  /** Strokes this close before a change already play the next chord. */
  early?: number;
}

/** One stroke for each chord, left to ring. */
export const letRing = (b: Bar, velocity: number): Stroke[] =>
  b.chords.map((c) => [c.at, c.length, velocity]);

/** Plays the chords in a rhythm. Quiet strokes only brush the upper notes. */
export function comp(
  b: Bar,
  part: string,
  strokes: readonly Stroke[],
  o: CompOptions = {},
): Note[] {
  const { gain = 1, strum = 0, early = 0.5 } = o;
  return strokes.flatMap(([at, length, velocity]) => {
    const { notes, end } = chordNear(b, at, early);
    return notes.slice(velocity < 0.5 ? 1 : 0).map((pitch, i) => ({
      part,
      at,
      pitch,
      length: Math.min(length, end - at),
      velocity: velocity * gain * (0.92 + 0.04 * i),
      late: i * strum,
    }));
  });
}

/** Chords held for as long as they last. Pads swell in slowly, which hides the joins. */
export function hold(b: Bar, part: string, gain = 1, skip = 0): Note[] {
  return b.chords.flatMap((c, i) =>
    b.voicings[i]!.slice(skip).map((pitch) => ({
      part,
      at: c.at,
      pitch,
      length: c.length,
      velocity: 0.6 * gain,
      late: 0,
    })),
  );
}

/** The tune of this bar, with an optional copy an octave or so away. */
export function sing(b: Bar, part: string, gain = 1, up = 0): Note[] {
  return put(
    part,
    b.tune.map((t) => ({ ...t, pitch: t.pitch + up })),
    gain,
  );
}

/** A chord tone a comfortable distance under every longer note of the tune. */
export function harmonise(b: Bar, part: string, gain = 1): Note[] {
  return b.tune
    .filter((t) => t.length >= 1)
    .map((t) => {
      const c = b.chords[chordIndex(b.chords, t.at)]!.chord;
      return {
        ...t,
        part,
        pitch: nearest(
          t.pitch - 6,
          c.tones.filter((pc) => pc !== t.pitch % 12),
        ),
        velocity: t.velocity * gain,
        late: 0,
      };
    });
}

/** Drums drawn as text, sixteen steps to a bar of four. */
export function drums(
  part: string,
  piece: keyof typeof DRUM,
  pattern: string,
  gain = 1,
  late = 0,
): Note[] {
  return grid(pattern).map((h) => ({
    part,
    at: h.at,
    pitch: DRUM[piece],
    length: 0.25,
    velocity: h.velocity * gain,
    late,
  }));
}

export interface BassRange {
  /** Pitch that roots are kept close to. */
  centre: number;
  low: number;
}

/** The root of each chord, kept in a narrow range. */
export const rootOf = (pc: number, r: BassRange) => {
  const p = closeTo(pc, r.centre);
  return p < r.low ? p + 12 : p;
};

/** One bass note just below or above the root that comes next. */
export function approach(next: number, scale: readonly number[], r: Rng): number {
  return chance(r, 0.35) ? next - 1 : stepBy(next, chance(r, 0.6) ? -1 : 1, scale);
}

/** Root and fifth of a chord, the fifth on whichever side is comfortable. */
export function rootAndFifth(b: Bar, i: number, r: BassRange) {
  const { chord } = b.chords[i]!;
  const root = rootOf(chord.bass, r);
  const wanted = (chord.root + 7) % 12;
  const has = chord.tones.includes(wanted) || chord.tones.length < 4;
  const pc = has ? wanted : chord.tones.find((t) => t !== chord.root && t !== chord.bass)!;
  const below = closeTo(pc, root - 5);
  const above = below + 12;
  // Stay out of the way of the chords: go down unless that is too low.
  return { root, fifth: below >= r.low ? below : above };
}

interface ArpOptions {
  /** Beats between notes. */
  step: number;
  /** Which chord notes to visit; numbers past the top wrap up an octave. */
  shape: readonly number[];
  length: number;
  up?: number;
  gain?: number;
  /** Share of notes that are played. */
  density?: number;
}

/** A broken chord. The shape runs on across bars, so odd lengths drift nicely. */
export function arpeggio(b: Bar, part: string, o: ArpOptions): Note[] {
  const { step, shape, length, up = 0, gain = 1, density = 1 } = o;
  const count = Math.round(b.beats / step);
  const tune = b.tune.filter((t) => t.length >= 0.75).map((t) => t.pitch);
  return Array.from({ length: count }, (_, i): Note[] => {
    if (!chance(b.random, density)) return [];
    const at = i * step;
    const c = chordIndex(b.chords, at);
    const { at: from, length: lasts } = b.chords[c]!;
    const notes = b.voicings[c]!;
    const n = shape[(b.index * count + i) % shape.length]!;
    const raw = notes[n % notes.length]! + 12 * Math.floor(n / notes.length) + up;
    // More than an octave above a note a semitone lower would grind; double that note instead.
    const grinds = [...notes, ...tune].some((v) => raw - v > 12 && (raw - v) % 12 === 1);
    return [
      {
        part,
        at,
        pitch: grinds ? raw - 1 : raw,
        length: Math.min(length, from + lasts + 0.25 - at),
        velocity: (at % 1 === 0 ? 0.66 : 0.52) * gain,
        late: 0,
      },
    ];
  }).flat();
}

/** Picks a rhythm, keeping to the first one more often than not. */
export const pattern = <T>(r: Rng, usual: T, others: readonly T[], often = 0.55): T =>
  chance(r, often) ? usual : choose(r, others);

/** A cymbal that grows until the next bar begins. */
export const swell = (b: Bar, part: string, gain = 1): Note => ({
  part,
  at: b.beats,
  pitch: DRUM.swell,
  length: 1,
  velocity: 0.64 * gain,
  late: -SWELL_PEAK,
});
