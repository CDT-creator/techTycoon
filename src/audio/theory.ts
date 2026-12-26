/**
 * Music theory as plain functions: note names, chords, voice leading, written
 * phrases and rhythm patterns. No sound here, and the same seed always gives the
 * same result. Pitches are MIDI numbers (C4 is 60), times are beats.
 */

/** Gives numbers from 0 up to 1. */
export type Rng = () => number;

/** Mulberry32: small, fast and good enough for music. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Folds several numbers into one seed. */
export function seedOf(...parts: number[]): number {
  let h = 0x811c9dc5;
  for (const p of parts) h = Math.imul(h ^ (p | 0), 0x01000193) ^ (h >>> 13);
  return h >>> 0;
}

export const chance = (r: Rng, p: number) => r() < p;

export function choose<T>(r: Rng, list: readonly T[]): T {
  return list[Math.min(list.length - 1, Math.floor(r() * list.length))]!;
}

/** Roughly bell-shaped, from -1 to 1 and mostly near 0. */
export const wander = (r: Rng) => (r() + r() + r()) / 1.5 - 1;

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const mod12 = (n: number) => ((n % 12) + 12) % 12;

function pitchClass(name: string): number {
  const base = LETTERS[name[0] ?? ''];
  if (base === undefined) throw new Error(`Not a note: ${name}`);
  let n = base;
  for (const c of name.slice(1)) n += c === '#' ? 1 : c === 'b' ? -1 : 0;
  return n;
}

/** 'Eb4' gives 63. */
export function midi(name: string): number {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Not a pitch: ${name}`);
  return pitchClass(m[1]!) + 12 * (Number(m[2]) + 1);
}

export const hertz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

/** Pitch classes of a major key. Minor keys are written as their relative major. */
export const majorKey = (tonic: string): number[] => MAJOR.map((i) => mod12(pitchClass(tonic) + i));

/**
 * Intervals of each chord type, most characteristic first. Voicings use the
 * front of the list, so the third and seventh are never left out.
 */
const QUALITIES: Record<string, number[]> = {
  '': [4, 7, 0],
  add9: [4, 14, 7, 0],
  '6': [4, 9, 7, 0],
  '69': [4, 9, 14, 7, 0],
  maj7: [4, 11, 7, 0],
  maj9: [4, 11, 14, 7, 0],
  'maj9#11': [4, 11, 14, 18, 7, 0],
  'maj7#11': [4, 11, 18, 7, 0],
  m: [3, 7, 0],
  m6: [3, 9, 7, 0],
  m69: [3, 9, 14, 7, 0],
  m7: [3, 10, 7, 0],
  m9: [3, 10, 14, 7, 0],
  m11: [3, 10, 17, 14, 7, 0],
  m7b5: [3, 10, 6, 0],
  dim7: [3, 9, 6, 0],
  '7': [4, 10, 7, 0],
  '9': [4, 10, 14, 7, 0],
  '13': [4, 10, 21, 14, 7, 0],
  '7b9': [4, 10, 13, 7, 0],
  '7b13': [4, 10, 20, 0],
  '9#11': [4, 10, 14, 18, 0],
  sus2: [2, 7, 0],
  sus4: [5, 7, 0],
  '7sus': [5, 10, 7, 0],
  '9sus': [5, 10, 14, 7, 0],
  '13sus': [5, 10, 21, 14, 7, 0],
};

export interface Chord {
  symbol: string;
  /** Pitch class of the root. */
  root: number;
  /** Pitch class played by the bass. */
  bass: number;
  /** Pitch classes, most characteristic first; the root is last. */
  tones: number[];
}

/** 'Abmaj9', 'C7b9' or 'Db/F'. */
export function chord(symbol: string): Chord {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(symbol);
  const intervals = m && QUALITIES[m[2]!];
  if (!m || !intervals) throw new Error(`Not a chord: ${symbol}`);
  const root = mod12(pitchClass(m[1]!));
  return {
    symbol,
    root,
    bass: m[3] ? mod12(pitchClass(m[3])) : root,
    tones: intervals.map((i) => mod12(root + i)),
  };
}

export interface ChordAt {
  chord: Chord;
  at: number;
  length: number;
}

/** Bars split by '|'. Several chords in a bar share it equally. */
export function progression(text: string, beats: number): ChordAt[][] {
  return text.split('|').map((bar) => {
    const symbols = bar.trim().split(/\s+/);
    const length = beats / symbols.length;
    return symbols.map((s, i) => ({ chord: chord(s), at: i * length, length }));
  });
}

/**
 * The notes that suit a chord inside a key: the key, bent so that nothing sits a
 * semitone from a chord tone borrowed from elsewhere.
 */
export function chordScale(key: readonly number[], c: Chord): number[] {
  const scale = new Set(key);
  for (const tone of c.tones) {
    if (scale.has(tone)) continue;
    for (const near of [mod12(tone + 1), mod12(tone - 1)])
      if (!c.tones.includes(near)) scale.delete(near);
    scale.add(tone);
  }
  return [...scale].sort((a, b) => a - b);
}

/** The nearest pitch to `from` whose pitch class is allowed. */
export function nearest(from: number, allowed: readonly number[]): number {
  for (let d = 0; d < 12; d++) {
    if (allowed.includes(mod12(from - d))) return from - d;
    if (allowed.includes(mod12(from + d))) return from + d;
  }
  return from;
}

/** Moves up (or down) by whole steps of a scale. */
export function stepBy(from: number, steps: number, scale: readonly number[]): number {
  let p = from;
  const dir = Math.sign(steps);
  for (let left = Math.abs(steps); left > 0;) {
    p += dir;
    if (scale.includes(mod12(p))) left--;
  }
  return p;
}

/** The pitch of a class that is closest to a centre. */
export const closeTo = (pc: number, centre: number) =>
  centre + ((((pc - centre) % 12) + 18) % 12) - 6;

export interface VoicingRange {
  low: number;
  high: number;
  /** How many notes to play. */
  size: number;
}

/** Lower is smoother: small steps from the last chord, clear spacing, no harsh pairs. */
function voicingCost(notes: number[], before: number[] | null, range: VoicingRange): number {
  const centre = (range.low + range.high) / 2;
  const mean = notes.reduce((a, b) => a + b, 0) / notes.length;
  let cost = Math.abs(mean - centre) * (before ? 0.5 : 2);
  for (let i = 0; i < notes.length; i++) {
    if (before) {
      const move = Math.abs(notes[i]! - before[Math.min(i, before.length - 1)]!);
      cost += move + (move > 5 ? 6 : 0);
    }
    for (let j = i + 1; j < notes.length; j++) if (notes[j]! - notes[i]! === 13) cost += 14;
    if (i === 0) continue;
    const gap = notes[i]! - notes[i - 1]!;
    if (gap > 9) cost += (gap - 9) * 2;
    // Close intervals turn to mud when they are low.
    if (gap < 3) cost += notes[i - 1]! < 55 ? 10 : 2;
    if (gap === 1 && i === notes.length - 1) cost += 6;
  }
  return cost;
}

/** The smoothest way to play a chord after the previous one. */
export function voicing(c: Chord, before: number[] | null, range: VoicingRange): number[] {
  const tones = c.tones.slice(0, range.size);
  let best: number[] = [];
  let bestCost = Infinity;
  const build = (i: number, notes: number[]) => {
    if (i === tones.length) {
      const sorted = [...notes].sort((a, b) => a - b);
      const cost = voicingCost(sorted, before, range);
      if (cost < bestCost) {
        bestCost = cost;
        best = sorted;
      }
      return;
    }
    const first = range.low + mod12(tones[i]! - range.low);
    for (let p = first; p <= range.high; p += 12) build(i + 1, [...notes, p]);
  };
  build(0, []);
  return best;
}

/** Voices a whole progression, each chord led from the one before. */
export function voiceLead(bars: ChordAt[][], range: VoicingRange): number[][][] {
  let before: number[] | null = null;
  return bars.map((bar) =>
    bar.map(({ chord: c }) => {
      const notes = voicing(c, before, range);
      before = notes;
      return notes;
    }),
  );
}

/** Leaves out chord notes that would grind against a long note of the tune. */
export function clearOf(notes: readonly number[], tune: readonly Tone[]): number[] {
  const grinds = (p: number) =>
    tune.some((t) => t.length >= 0.75 && [1, -1, 13, -13].includes(t.pitch - p));
  return notes.filter((p) => !grinds(p));
}

/** A note inside a bar. */
export interface Tone {
  at: number;
  length: number;
  pitch: number;
  velocity: number;
}

const LOUDNESS: Record<string, number> = { '!': 0.85, '?': 0.4 };

/**
 * A written tune. Bars are split by '|'. 'C5/1.5' is a note and its length in
 * beats, '-/1' is a rest and '=/1' holds the note before. A trailing '!' is
 * louder and '?' is softer.
 */
export function phrase(text: string): Tone[][] {
  let held: Tone | null = null;
  return text.split('|').map((bar) => {
    const notes: Tone[] = [];
    let at = 0;
    for (const token of bar.trim().split(/\s+/)) {
      const m = /^([^/]+)\/([\d.]+)([!?]?)$/.exec(token);
      if (!m) throw new Error(`Not a note: ${token}`);
      const length = Number(m[2]);
      if (m[1] === '=') {
        if (!held) throw new Error('Nothing to hold');
        held.length += length;
      } else if (m[1] === '-') {
        held = null;
      } else {
        held = { at, length, pitch: midi(m[1]!), velocity: LOUDNESS[m[3]!] ?? 0.64 };
        notes.push(held);
      }
      at += length;
    }
    return notes;
  });
}

/** Total length of each written bar, to check nothing is missing. */
export function barLengths(text: string): number[] {
  return text.split('|').map((bar) =>
    bar
      .trim()
      .split(/\s+/)
      .reduce((sum, token) => sum + Number(/\/([\d.]+)/.exec(token)?.[1] ?? 0), 0),
  );
}

export interface Hit {
  at: number;
  velocity: number;
}
const HITS: Record<string, number> = { X: 0.95, x: 0.75, o: 0.5, '.': 0.28 };

/** A rhythm drawn as text: X loud, x normal, o soft, '.' a ghost, '-' nothing. */
export function grid(pattern: string, step = 0.25): Hit[] {
  return [...pattern.replaceAll(' ', '')].flatMap((c, i) =>
    HITS[c] ? [{ at: i * step, velocity: HITS[c] }] : [],
  );
}

/** Delays every second step of length `unit`. 0.5 is straight, 0.67 is a full shuffle. */
export function swing(at: number, unit: number, amount: number): number {
  const pair = unit * 2;
  const start = Math.floor(at / pair + 1e-6) * pair;
  const inside = (at - start) / pair;
  return (
    start + pair * (inside < 0.5 ? inside * 2 * amount : amount + (inside - 0.5) * 2 * (1 - amount))
  );
}

export interface VaryOptions {
  random: Rng;
  /** Pitch classes that may be added at a time in the bar. */
  scaleAt(at: number): readonly number[];
  /** 0 leaves the tune as written, 1 changes it a lot. */
  amount: number;
  /** Shortest note worth adding, in beats. */
  smallest?: number;
}

/**
 * Plays a written bar the way a musician would the next time round: a neighbour
 * note here, a grace note there, sometimes a gap. Long notes and first notes stay
 * put, so the tune can always be recognised.
 */
export function vary(notes: readonly Tone[], o: VaryOptions): Tone[] {
  const { random: r, scaleAt, amount, smallest = 0.5 } = o;
  return notes.flatMap((n, i): Tone[] => {
    const next = notes[i + 1];
    const weak = i > 0 && n.at % 1 !== 0;
    if (weak && n.length <= 0.5 && next && chance(r, amount * 0.16)) return [];
    if (n.length >= smallest * 3 && chance(r, amount * 0.3)) {
      // Lean away from the note and come back to it.
      const side = stepBy(n.pitch, chance(r, 0.6) ? 1 : -1, scaleAt(n.at));
      const first = n.length - smallest * 2;
      return [
        { ...n, length: first },
        { ...n, at: n.at + first, length: smallest, pitch: side, velocity: n.velocity * 0.8 },
        { ...n, at: n.at + first + smallest, length: smallest, velocity: n.velocity * 0.86 },
      ];
    }
    if (next && n.length >= 1 && n.at + n.length === next.at && chance(r, amount * 0.35)) {
      // Fill a skip with the step that leads into the next note.
      const gap = next.pitch - n.pitch;
      if (Math.abs(gap) >= 3) {
        const lead = stepBy(next.pitch, -Math.sign(gap), scaleAt(n.at));
        return [
          { ...n, length: n.length - smallest },
          {
            ...n,
            at: next.at - smallest,
            length: smallest,
            pitch: lead,
            velocity: n.velocity * 0.78,
          },
        ];
      }
    }
    return [n];
  });
}
