/**
 * Turns a written track into notes, one bar at a time. Pure: the audio side only
 * plays what comes out of here, so the music itself can be tested.
 */
import {
  chance,
  type ChordAt,
  chordScale,
  clearOf,
  phrase,
  progression,
  type Rng,
  rng,
  seedOf,
  swing,
  type Tone,
  vary,
  voiceLead,
  type VoicingRange,
  wander,
} from './theory';

export type Mood = 'design' | 'reveal' | 'calm';
/** What the band does in a bar. A reveal is a hush that opens into a lift. */
export type Feel = 'design' | 'calm' | 'hush' | 'lift';

export type InstrumentId =
  | 'piano'
  | 'epiano'
  | 'vibes'
  | 'marimba'
  | 'glass'
  | 'nylon'
  | 'upright'
  | 'round'
  | 'sub'
  | 'synthBass'
  | 'pluck'
  | 'lead'
  | 'flute'
  | 'warmPad'
  | 'airPad'
  | 'kit';

/** Pieces of the drum kit. They travel as pitches, like any other note. */
export const DRUM = {
  kick: 36,
  rim: 37,
  snare: 38,
  clap: 39,
  brush: 40,
  sweep: 41,
  hat: 42,
  open: 46,
  ride: 51,
  swell: 55,
  snap: 60,
  shaker: 70,
} as const;

/** Seconds the cymbal swell takes to reach its top. */
export const SWELL_PEAK = 1.7;

export interface Part {
  instrument: InstrumentId;
  /** Decibels. */
  level: number;
  /** -1 left to 1 right. */
  pan?: number;
  /** Decibels sent to the room. */
  room?: number;
  /** Decibels sent to the echo. */
  echo?: number;
  /** Cuts everything above this, in hertz. */
  tone?: number;
  tremolo?: { rate: number; depth: number; wide?: boolean };
  chorus?: boolean;
  /** Dips by this share whenever the kick plays. */
  duck?: number;
  /** Falls silent the moment a hush begins, without waiting for the bar. */
  hushed?: boolean;
  /** Most notes this part may hold at once. */
  voices?: number;
}

export interface Note extends Tone {
  part: string;
  /** Seconds after the written time: strums, laid-back drums, human error. */
  late: number;
}

export interface Section {
  chords: string;
  /** Tunes for this section. The first time round plays the first one. */
  tunes: string[];
}

export interface Track {
  id: string;
  name: string;
  /** One plain line for the music menu. */
  blurb: string;
  bpm: number;
  beats: number;
  key: readonly number[];
  swing?: { unit: number; amount: number };
  /** Slows down a little at the end of every phrase. */
  rubato?: number;
  /** Timing error in seconds, at most. */
  loose: number;
  voicing: VoicingRange;
  parts: Record<string, Part>;
  /** Evens out loudness between tracks, in decibels. Measured, not guessed. */
  trim: number;
  space: 'room' | 'hall';
  /** Length of the echo in beats. */
  echo?: number;
  /** Tape wobble in milliseconds. */
  wobble?: number;
  /** Tape hiss and crackle, in decibels. */
  hiss?: number;
  sections: Record<string, Section>;
  intro: string[];
  loop: string[];
  play(bar: Bar): Note[];
}

interface ReadySection {
  chords: ChordAt[][];
  voicings: number[][][];
  tunes: Tone[][][];
}

/** Everything a track needs to know to play one bar. */
export interface Bar {
  index: number;
  section: string;
  /** Position inside the section, from 0. */
  step: number;
  /** Bars in this section. */
  bars: number;
  /** How many times this section has already been played. */
  pass: number;
  feel: Feel;
  /** The last bar of a hush, just before the lift. */
  rising: boolean;
  beats: number;
  chords: ChordAt[];
  voicings: number[][];
  /** Scales that suit each chord. */
  scales: number[][];
  /** The chord that starts the next bar. */
  next: ChordAt;
  nextVoicing: number[];
  tune: Tone[];
  random: Rng;
}

export interface Place {
  section: string;
  step: number;
  bars: number;
  pass: number;
}

export class Arranger {
  private sections = new Map<string, ReadySection>();
  private seconds: number;

  constructor(
    readonly track: Track,
    private seed: number,
  ) {
    for (const [name, s] of Object.entries(track.sections)) {
      const chords = progression(s.chords, track.beats);
      this.sections.set(name, {
        chords,
        voicings: voiceLead(chords, track.voicing),
        tunes: s.tunes.map(phrase),
      });
    }
    this.seconds = 60 / track.bpm;
  }

  private ready(name: string): ReadySection {
    const s = this.sections.get(name);
    if (!s) throw new Error(`${this.track.id} has no section ${name}`);
    return s;
  }

  /** Bars in the introduction and one time round the loop. */
  get formLength(): number {
    const { intro, loop } = this.track;
    return [...intro, ...loop].reduce((n, name) => n + this.ready(name).chords.length, 0);
  }

  /** Where a bar falls in the form: the introduction once, then the loop for ever. */
  place(index: number): Place {
    const { intro, loop } = this.track;
    const seen = new Map<string, number>();
    let left = index;
    for (let i = 0; ; i++) {
      const name = i < intro.length ? intro[i]! : loop[(i - intro.length) % loop.length]!;
      const bars = this.ready(name).chords.length;
      const pass = seen.get(name) ?? 0;
      if (left < bars) return { section: name, step: left, bars, pass };
      left -= bars;
      seen.set(name, pass + 1);
    }
  }

  /** Seconds each beat of a bar lasts. */
  beatLength(index: number): number {
    const { rubato = 0 } = this.track;
    const { step, bars } = this.place(index);
    const inPhrase = step % 4;
    const ending = step === bars - 1 ? 2 : inPhrase === 3 ? 1 : 0;
    return this.seconds * (1 + rubato * ending);
  }

  /** The written tune and the chords of a bar, thinned out where they would clash. */
  private page(at: Place) {
    const s = this.ready(at.section);
    const chords = s.chords[at.step]!;
    const written = s.tunes[at.pass % Math.max(1, s.tunes.length)]?.[at.step] ?? [];
    const voicings = s.voicings[at.step]!.map((v, i) => {
      const { at: from, length } = chords[i]!;
      return clearOf(
        v,
        written.filter((t) => t.at < from + length && t.at + t.length > from),
      );
    });
    return { chords, written, voicings };
  }

  /** Once a tune is familiar it sometimes rests for a phrase and lets the band play. */
  private sitsOut(index: number, { pass, step }: Place): boolean {
    const phraseStart = index - (step % 4);
    return pass > 1 && chance(rng(seedOf(this.seed, phraseStart, 31)), 0.25);
  }

  private describe(index: number, feel: Feel, rising: boolean): Bar {
    const at = this.place(index);
    const { chords, written, voicings } = this.page(at);
    const after = this.page(this.place(index + 1));
    const random = rng(seedOf(this.seed, index, 7919));
    const scales = chords.map((c) => chordScale(this.track.key, c.chord));
    const amount = Math.min(0.85, 0.12 + at.pass * 0.22);
    return {
      ...at,
      index,
      feel,
      rising,
      beats: this.track.beats,
      chords,
      voicings,
      scales,
      next: after.chords[0]!,
      nextVoicing: after.voicings[0]!,
      tune: this.sitsOut(index, at)
        ? []
        : // The end of a phrase stays as written, so the tune can breathe.
          at.step % 4 === 3
          ? written
          : vary(written, { random, amount, scaleAt: (t) => scales[chordIndex(chords, t)]! }),
      random,
    };
  }

  /** The notes of one bar, timed in beats from its start. */
  bar(index: number, feel: Feel = 'design', rising = false): Note[] {
    const bar = this.describe(index, feel, rising);
    const { swing: sw, loose } = this.track;
    const human = rng(seedOf(this.seed, index, 104729));
    return this.track.play(bar).map((n) => ({
      ...n,
      at: sw ? swing(n.at, sw.unit, sw.amount) : n.at,
      velocity: Math.min(1, n.velocity * phraseArc(bar, n.at) * (1 + 0.07 * wander(human))),
      late: n.late + loose * wander(human),
    }));
  }
}

/** Rises towards the third bar of every four, then eases off. */
function phraseArc(b: Bar, at: number): number {
  const x = ((b.step % 4) + at / b.beats) / 4;
  return 0.93 + 0.12 * Math.sin(Math.PI * Math.min(1, x * 1.15));
}

export function chordIndex(chords: readonly ChordAt[], at: number): number {
  let i = 0;
  while (i + 1 < chords.length && chords[i + 1]!.at <= at + 1e-6) i++;
  return i;
}
