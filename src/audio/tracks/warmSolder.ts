import {
  approach,
  arpeggio,
  comp,
  drums,
  hold,
  letRing,
  pattern,
  put,
  rootAndFifth,
  rootOf,
  sing,
  type Stroke,
  swell,
} from '../band';
import type { Bar, Note, Track } from '../score';
import { chance, majorKey } from '../theory';

const BASS = { centre: 41, low: 34 };

/** Lazy, slightly late chords. The gaps matter as much as the notes. */
const WHOLE: Stroke[] = [
  [0, 1.4, 0.7],
  [1.5, 0.45, 0.46],
  [2.5, 1.4, 0.6],
];
const WHOLE_MORE: Stroke[][] = [
  [
    [0, 2.2, 0.7],
    [2.5, 1.4, 0.54],
  ],
  [
    [0, 0.9, 0.66],
    [1.75, 2.1, 0.62],
  ],
  [
    [0, 1.4, 0.7],
    [1.75, 0.6, 0.5],
    [2.75, 1.2, 0.58],
  ],
];
const HALVES: Stroke[] = [
  [0, 1.7, 0.68],
  [2, 1.8, 0.62],
];
const HALVES_MORE: Stroke[][] = [
  [
    [0, 1.4, 0.68],
    [1.75, 1.2, 0.6],
    [3, 0.9, 0.46],
  ],
  [
    [0, 1.2, 0.66],
    [1.5, 0.4, 0.44],
    [2, 1.9, 0.62],
  ],
];

const KICKS = [
  'X--- --o- --x- ----',
  'X--- ---o --x- -o--',
  'X--o ---- --x- ----',
  'X--- --o- -ox- ----',
];
const HATS = ['x-o- x-o- x-o- x-o-', 'x-o- x-oo x-o- x-o-', 'x-o- x-o- x-oo x-.o'];

function bass(b: Bar): Note[] {
  const next = rootOf(b.next.chord.bass, BASS);
  return b.chords.flatMap((c, i) => {
    const { root, fifth } = rootAndFifth(b, i, BASS);
    const lead = approach(next, b.scales.at(-1)!, b.random);
    if (c.length < b.beats)
      return put('bass', [
        { at: c.at, length: 1.3, pitch: root, velocity: 0.72 },
        i === b.chords.length - 1
          ? { at: 3.5, length: 0.45, pitch: lead, velocity: 0.56 }
          : { at: c.at + 1.5, length: 0.4, pitch: fifth, velocity: 0.5 },
      ]);
    const middle = pattern(b.random, root, root < 40 ? [fifth, root + 12] : [fifth]);
    return put('bass', [
      { at: 0, length: 1.35, pitch: root, velocity: 0.74 },
      ...(chance(b.random, 0.4) ? [{ at: 1.5, length: 0.4, pitch: root, velocity: 0.44 }] : []),
      { at: 2.5, length: 0.95, pitch: middle, velocity: 0.62 },
      ...(chance(b.random, 0.7) ? [{ at: 3.5, length: 0.45, pitch: lead, velocity: 0.52 }] : []),
    ]);
  });
}

function kit(b: Bar): Note[] {
  const r = b.random;
  const turn = b.step === b.bars - 1;
  const late = 0.011;
  // Every other quiet section starts with nothing but the hats.
  if (b.section === 'rest' && b.pass % 2 && b.step < 4) return drums('tops', 'hat', HATS[0]!, 0.7);
  return [
    ...drums('drums', 'kick', pattern(r, KICKS[0]!, KICKS)),
    ...drums(
      'drums',
      'snare',
      turn
        ? '---- x--. ---- x-oo'
        : pattern(r, '---- x--- ---- x---', ['---- x--. -.-- x---', '---- x--- -.-. x---']),
      0.84,
      late,
    ),
    ...drums('tops', 'hat', pattern(r, HATS[0]!, HATS), 0.86),
    ...(turn ? drums('tops', 'open', '---- ---- ---- --x-', 0.7) : []),
  ];
}

export const warmSolder: Track = {
  id: 'warm-solder',
  name: 'Warm solder',
  blurb: 'Dusty drums and electric piano for a long evening in the garage.',
  bpm: 78,
  beats: 4,
  key: majorKey('Eb'),
  swing: { unit: 0.25, amount: 0.58 },
  loose: 0.009,
  voicing: { low: 53, high: 72, size: 4 },
  parts: {
    keys: {
      instrument: 'epiano',
      chorus: true,
      level: -12,
      room: -15,
      tone: 4200,
      tremolo: { rate: 3.6, depth: 0.34, wide: true },
    },
    lead: {
      instrument: 'vibes',
      level: -9,
      pan: 0.18,
      room: -10,
      echo: -17,
      tremolo: { rate: 4.4, depth: 0.22 },
    },
    pad: { instrument: 'warmPad', level: -16.5, room: -14 },
    bass: { instrument: 'round', level: -12, voices: 2 },
    drums: { instrument: 'kit', level: -13, room: -22, tone: 6200, hushed: true },
    tops: { instrument: 'kit', level: -9.5, pan: -0.22, room: -24, tone: 8200, hushed: true },
    air: { instrument: 'kit', level: -13, room: -12 },
  },
  trim: 0.6,
  space: 'room',
  echo: 0.75,
  wobble: 1,
  hiss: -52,
  sections: {
    intro: { chords: 'Abmaj9 | Gm7 C7b9 | Fm9 | Bb9sus', tunes: [] },
    a: {
      chords: 'Fm9 | Bb13 | Ebmaj9 | Cm9 | Abmaj9 | Gm7 C7b9 | Fm9 | Bb9sus Bb13',
      tunes: [
        `-/.5 C5/.5 Eb5/.5 C5/.5 G4/1.5 -/.5 | -/.5 D5/.5 C5/.5 Bb4/.5 G4/2 |
         -/.5 Bb4/.5 D5/.5 Bb4/.5 F4/1.5 -/.5 | -/1 G4/.5 Bb4/.5 D5/1 C5/1 |
         -/.5 Eb5/.5 G5/.5 Eb5/.5 Bb4/1.5 -/.5 | -/.5 D5/.5 F5/.5 D5/.5 Db5/.5 Bb4/.5 G4/1 |
         Ab4/1.5 G4/.5 Ab4/.5 C5/1 -/.5 | C5/1 Eb5/.5 C5/.5 D5/1.5 -/.5`,
        `Eb5/2 -/.5 C5/.5 Ab4/1 | G4/1.5 Bb4/.5 D5/2 | D5/2 -/.5 Bb4/.5 G4/1 |
         F4/1.5 G4/.5 Bb4/2 | C5/1.5 Eb5/.5 G5/1 F5/.5 Eb5/.5 | D5/1 F5/1 E5/1 Db5/1 |
         C5/1.5 Ab4/.5 F4/.5 G4/.5 Ab4/1 | Bb4/2.5 -/1.5`,
      ],
    },
    b: {
      chords: 'Abmaj9 | Abm9 Db13 | Gm9 | C7b9 | Fm9 | Bb13 | Ebmaj9 | Ebmaj9 C7b9',
      tunes: [
        `Eb5/1.5 C5/.5 G4/1 Bb4/1 | Eb5/1.5 B4/.5 Bb4/1 Ab4/1 | D5/1.5 Bb4/.5 F4/1 A4/1 |
         Db5/1.5 Bb4/.5 G4/1 E4/1 | -/.5 F4/.5 G4/.5 Ab4/.5 C5/1 Eb5/1 |
         D5/1 C5/.5 D5/.5 G5/1.5 -/.5 | F5/1 D5/.5 Bb4/1.5 -/1 | -/2 G4/.5 Bb4/.5 Db5/.5 C5/.5`,
      ],
    },
    rest: {
      chords: 'Abmaj9 | Gm7 | Fm9 | Ebmaj9 | Abmaj9 | Gm7 C7b9 | Fm9 | Bb9sus',
      tunes: [
        `-/2 G5/.5 Eb5/.5 C5/1 | -/4 | -/2 Eb5/.5 C5/.5 Ab4/1 | -/4 |
         -/2 C5/.5 Eb5/.5 G5/1 | -/2 E5/.5 Db5/.5 Bb4/1 | -/1 Ab4/.5 C5/.5 Eb5/1 C5/1 | Bb4/2 -/2`,
      ],
    },
  },
  intro: ['intro'],
  loop: ['a', 'a', 'b', 'a', 'rest', 'a', 'b', 'rest'],

  play(b) {
    const two = b.chords.length > 1;
    if (b.feel === 'hush')
      return [
        ...hold(b, 'pad', 1.3),
        ...comp(b, 'keys', letRing(b, 0.52), { strum: 0.05 }),
        ...arpeggio(b, 'lead', {
          step: 0.5,
          shape: [1, 3, 2, 4, 3, 5],
          length: 1.5,
          up: 12,
          gain: 0.62,
          density: 0.7,
        }),
        ...(b.rising ? [swell(b, 'air')] : []),
      ];
    const calm = b.feel === 'calm';
    const opening = b.section === 'intro';
    const strokes = pattern(b.random, two ? HALVES : WHOLE, two ? HALVES_MORE : WHOLE_MORE);
    const resting = b.section === 'rest';
    const singing = !calm || b.step < 4;
    return [
      ...comp(b, 'keys', calm ? letRing(b, 0.55) : strokes, {
        strum: 0.011,
        gain: resting ? 1.08 : 1,
      }),
      ...(opening && b.step < 2 ? [] : bass(b)),
      ...(calm || (opening && b.step < 2) ? [] : kit(b)),
      ...(singing ? sing(b, 'lead', calm ? 0.8 : 1) : []),
      ...(b.feel === 'lift' ? sing(b, 'lead', 0.6, 12) : []),
      ...(b.section === 'b' || b.feel === 'lift' || calm ? hold(b, 'pad', 1, 1) : []),
    ];
  },
};
