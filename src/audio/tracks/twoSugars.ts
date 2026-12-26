import {
  approach,
  comp,
  drums,
  letRing,
  pattern,
  put,
  rootOf,
  sing,
  type Stroke,
  swell,
} from '../band';
import type { Bar, Note, Track } from '../score';
import { chance, choose, majorKey, nearest } from '../theory';

const BASS = { centre: 41, low: 34 };

/** The left hand answers between the beats and leaves the downbeats to the bass. */
const COMPS: Stroke[][] = [
  [
    [0, 1.2, 0.5],
    [1.5, 0.5, 0.54],
  ],
  [
    [1.5, 0.5, 0.54],
    [3.5, 0.5, 0.5],
  ],
  [
    [0.5, 0.6, 0.5],
    [2.5, 1.2, 0.54],
  ],
  [
    [1, 0.4, 0.5],
    [2.5, 0.8, 0.54],
  ],
];
const OPENING: Stroke[] = [
  [0, 1.9, 0.56],
  [2, 0.9, 0.5],
  [3, 0.9, 0.52],
];
const SPLIT: Stroke[][] = [
  [
    [0, 1, 0.5],
    [1.5, 0.9, 0.54],
  ],
  [
    [0.5, 0.8, 0.5],
    [2, 1, 0.54],
  ],
];

/** Four steps to a bar: the root, two notes on the way, and one that leans into what comes next. */
function walk(b: Bar): Note[] {
  const r = b.random;
  const steps = b.chords.flatMap((c, i) => {
    const [third, seventh] = c.chord.tones;
    const root = rootOf(c.chord.bass, BASS);
    const target = rootOf((b.chords[i + 1] ?? b.next).chord.bass, BASS);
    // Up from a low root and down from a high one, to stay in the comfortable middle.
    const up = root < 40 || (root <= 45 && target >= root);
    const near = up ? nearest(root + 4, [third!]) : nearest(root - 2, [seventh!]);
    const far = up ? root + 7 : root - 5;
    const lean = approach(target, b.scales[i]!, r);
    if (c.length < 4) return [root, chance(r, 0.5) ? near : lean];
    const [then, after] = choose(r, [
      [near, far],
      [near, far],
      [far, near],
      [near, root],
    ]);
    // Leaning from the note just played would sound stuck, so come from the other side.
    return [root, then!, after!, lean === after ? 2 * target - lean : lean];
  });
  const notes = steps.map((pitch, i) => ({
    at: i,
    length: 0.92,
    pitch,
    velocity: i % 2 ? 0.7 : 0.64,
  }));
  const skip = chance(r, 0.22) ? [{ at: 1.5, length: 0.3, pitch: steps[1]!, velocity: 0.4 }] : [];
  return put('bass', [...notes, ...skip]);
}

function kit(b: Bar): Note[] {
  const ride = b.section === 'b' || b.feel === 'lift';
  const turn = b.step === b.bars - 1;
  return [
    ...drums('drums', 'kick', 'o--- .--- o--- .---', 0.55),
    ...drums(
      'drums',
      'brush',
      turn
        ? '--.- x--- --o- x-o-'
        : pattern(b.random, '---- x--- ---- x---', ['---- x--- --.- x---', '---- x-.- ---- x---']),
      0.8,
    ),
    ...drums('tops', 'sweep', 'x--- o--- x--- o---', 0.9),
    ...(ride
      ? drums(
          'tops',
          'ride',
          pattern(b.random, 'x--- x-o- x--- x-o-', ['x--- x-o- x--- x---']),
          0.62,
        )
      : drums('tops', 'hat', '---- o--- ---- o---', 0.7)),
  ];
}

export const twoSugars: Track = {
  id: 'two-sugars',
  name: 'Two sugars',
  blurb: 'Piano, bass and brushes, like a trio in the corner of a small café.',
  bpm: 112,
  beats: 4,
  key: majorKey('Bb'),
  swing: { unit: 0.5, amount: 0.63 },
  loose: 0.009,
  voicing: { low: 50, high: 67, size: 3 },
  parts: {
    piano: { instrument: 'piano', level: -12.5, room: -12, voices: 14 },
    vibes: {
      instrument: 'vibes',
      level: -13,
      pan: 0.28,
      room: -9,
      tremolo: { rate: 5.2, depth: 0.2 },
    },
    bass: { instrument: 'upright', level: -10.5, pan: -0.08, room: -24, voices: 2 },
    drums: { instrument: 'kit', level: -6, pan: 0.08, room: -15, hushed: true },
    tops: { instrument: 'kit', level: -9.5, pan: 0.26, room: -16, hushed: true },
    air: { instrument: 'kit', level: -15, room: -12 },
  },
  trim: 0.4,
  space: 'room',
  sections: {
    intro: { chords: 'Cm9 | F13 | Dm7 G7b9 | Cm9 F13', tunes: [] },
    a: {
      chords: 'Bb69 | G7b9 | Cm9 | F13 | Dm7 | G7b9 | Cm9 F13 | Bb69',
      tunes: [
        `-/.5 F5/.5 D5/.5 Bb4/.5 C5/1 D5/1 | F5/1.5 D5/.5 B4/1 -/1 |
         -/.5 Eb5/.5 C5/.5 Bb4/.5 D5/1.5 C5/.5 | A4/2 -/2 |
         -/.5 F5/.5 D5/.5 C5/.5 A4/1 C5/1 | B4/1 D5/.5 F5/.5 Ab5/1 F5/1 |
         Eb5/1 G5/.5 Eb5/.5 D5/1 A4/1 | Bb4/2 -/2`,
        `D5/1 F5/.5 G5/1 F5/.5 D5/1 | B4/1 D5/.5 F5/1.5 -/1 |
         Eb5/1 G5/.5 Bb5/1 G5/.5 Eb5/1 | D5/1 C5/.5 A4/1.5 -/1 |
         -/1 F5/.5 A5/.5 D5/1 C5/1 | B4/1 D5/.5 F5/.5 Ab5/1.5 -/.5 |
         G5/.5 Eb5/.5 C5/1 A4/.5 C5/.5 D5/1 | Bb4/1.5 D5/.5 F5/1 -/1`,
      ],
    },
    b: {
      chords: 'Ebmaj9 | Ab9#11 | Dm7 | G7b9 | C13 | C13 | Cm9 | F9sus F7b9',
      tunes: [
        `G5/1.5 F5/.5 D5/2 | C5/1 D5/.5 Gb5/1.5 -/1 | F5/1.5 D5/.5 A4/1 C5/1 |
         B4/1.5 D5/.5 Ab4/1 -/1 | -/.5 E5/.5 G5/.5 A5/1 G5/.5 E5/1 | D5/1.5 E5/.5 C5/1 -/1 |
         -/.5 G4/.5 C5/.5 Eb5/.5 G5/1 F5/1 | Eb5/1 D5/.5 C5/.5 Gb5/1 Eb5/1`,
      ],
    },
    rest: {
      chords: 'Bb69 | Ebmaj9 | Dm7 | G7b9 | Cm9 | F13 | Bb69 | F9sus',
      tunes: [
        `-/4 | -/2.5 D5/.5 G5/1 | F5/1 -/3 | -/2.5 D5/.5 F5/1 | Eb5/1 -/3 |
         -/1.5 A4/.5 C5/.5 D5/.5 A5/1 | G5/.5 F5/.5 D5/1 -/2 | -/4`,
      ],
    },
  },
  intro: ['intro'],
  loop: ['a', 'a', 'b', 'a', 'rest', 'a', 'b', 'a', 'rest'],

  play(b) {
    const two = b.chords.length > 1;
    if (b.feel === 'hush')
      return [
        ...comp(b, 'piano', letRing(b, 0.68), { strum: 0.07 }),
        ...sing(b, 'vibes', 0.8),
        ...(b.rising ? [swell(b, 'air')] : []),
      ];
    const calm = b.feel === 'calm';
    const early = b.section === 'intro' && b.step < 2;
    const strokes = early ? OPENING : choose(b.random, two ? SPLIT : COMPS);
    return [
      ...comp(b, 'piano', calm ? letRing(b, 0.52) : strokes, {
        gain: b.section === 'rest' ? 1.1 : 0.95,
      }),
      ...(early ? [] : walk(b)),
      ...(calm || early ? [] : kit(b)),
      ...(calm && b.step >= 4 ? [] : sing(b, 'piano', calm ? 0.9 : 1.15)),
      ...(b.feel === 'lift' ? sing(b, 'vibes', 0.8) : []),
    ];
  },
};
