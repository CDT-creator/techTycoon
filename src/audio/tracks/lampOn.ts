import { harmonise, hold, put, rootOf, sing } from '../band';
import type { Bar, Note, Track } from '../score';
import { chance, majorKey } from '../theory';

const LOW = { centre: 39, low: 34 };

/**
 * The left hand: a low note, then the chord opened out above it. The pedal is
 * down, so every note rings to the end of the bar.
 */
function leftHand(b: Bar, gain: number): Note[] {
  const { chord } = b.chords[0]!;
  const root = rootOf(chord.bass, LOW);
  const v = b.voicings[0]!;
  const shape = chance(b.random, 0.6) ? [0, 1, 2, 1, 0] : [1, 0, 2, 1, 2];
  const ending = b.step === b.bars - 1;
  const upper = (ending ? shape.slice(0, 3) : shape).map((n, i) => ({
    at: 0.5 + i * 0.5,
    length: b.beats - 0.5 - i * 0.5,
    pitch: v[n % v.length]!,
    velocity: (0.42 + 0.03 * (i % 2)) * gain,
  }));
  return put('piano', [{ at: 0, length: b.beats, pitch: root, velocity: 0.52 * gain }, ...upper]);
}

export const lampOn: Track = {
  id: 'lamp-still-on',
  name: 'Lamp still on',
  blurb: 'A quiet piano, late at night, when everyone else has gone home.',
  bpm: 82,
  beats: 3,
  key: majorKey('Db'),
  rubato: 0.05,
  loose: 0.012,
  voicing: { low: 49, high: 65, size: 3 },
  parts: {
    piano: { instrument: 'piano', level: -11, room: -8, voices: 18 },
    pad: { instrument: 'airPad', level: -24, room: -10 },
    glass: { instrument: 'glass', level: -19, pan: 0.25, room: -5, echo: -10 },
  },
  trim: 1,
  space: 'hall',
  echo: 1.5,
  wobble: 0.14,
  hiss: -60,
  sections: {
    intro: { chords: 'Dbadd9 | Gbmaj9 | Dbadd9 | Ab9sus', tunes: [] },
    a: {
      chords: 'Dbadd9 | Ab/C | Bbm9 | Bbm7/Ab | Gbmaj9 | Db/F | Ebm9 | Ab9sus',
      tunes: [
        `F5/1.5 Eb5/.5 Db5/1 | Eb5/2 Ab4/1 | Db5/1.5 C5/.5 Bb4/1 | Ab4/2 Db5/1 |
         Bb4/1 Db5/1 F5/1 | Ab5/2 F5/1 | Gb5/1.5 F5/.5 Db5/1 | Eb5/2 -/1`,
        `F5/1.5 Eb5/.5 Ab5/1 | Eb5/2 C5/1 | Db5/1.5 Eb5/.5 F5/1 | Ab5/2 F5/1 |
         Bb5/1.5 Ab5/.5 F5/1 | Db5/2 Ab4/1 | Bb4/1 Db5/.5 F5/.5 Eb5/1 | Db5/1 Eb5/1 -/1`,
      ],
    },
    b: {
      chords: 'Gbmaj9 | Ab/Gb | Fm7 | Bbm9 | Ebm9 | Ab13 | Dbmaj9 | Dbmaj9',
      tunes: [
        `Bb5/2 Ab5/1 | Eb5/3 | Ab5/2 F5/1 | Db5/3 | Gb5/1 F5/1 Db5/1 | C5/1 Eb5/1 F5/1 |
         F5/1 Eb5/1 C5/1 | Ab4/2 -/1`,
      ],
    },
    c: {
      chords: 'Gbmaj9 | Gbm6 | Db/F | Bb7b9 | Ebm9 | Ab7b9 | Db69 | Db69',
      tunes: [
        `F5/1 Ab5/1 Bb5/1 | A5/1.5 Gb5/.5 Eb5/1 | Ab5/1 F5/1 Db5/1 | D5/1.5 F5/.5 Ab5/1 |
         Gb5/1.5 F5/.5 Bb4/1 | Gb5/1 Eb5/1 C5/1 | Db5/1.5 Eb5/.5 F5/1 | Ab5/2 -/1`,
      ],
    },
  },
  intro: ['intro'],
  loop: ['a', 'a', 'b', 'a', 'c', 'a', 'b', 'c'],

  play(b) {
    if (b.feel === 'hush') return [...hold(b, 'pad', 1.4), ...sing(b, 'glass', 0.9, 12)];
    const calm = b.feel === 'calm';
    const full = b.section === 'c' || b.pass > 1 || b.feel === 'lift';
    return [
      ...leftHand(b, calm ? 0.85 : 1),
      ...sing(b, 'piano', calm ? 0.95 : 1.12),
      ...(full && !calm ? harmonise(b, 'piano', 0.62) : []),
      ...(full || calm || b.section === 'b' ? hold(b, 'pad', calm ? 0.8 : 1) : []),
      ...(b.feel === 'lift' ? sing(b, 'glass', 0.8, 12) : []),
    ];
  },
};
