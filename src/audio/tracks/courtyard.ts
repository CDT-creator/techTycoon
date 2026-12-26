import {
  approach,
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

const BASS = { centre: 40, low: 33 };

/** Two-bar guitar rhythms. The last stroke leans into the next bar. */
const FIRST: Stroke[] = [
  [0, 1.2, 0.62],
  [1.5, 1.2, 0.56],
  [3, 0.8, 0.6],
];
const SECOND: Stroke[] = [
  [0.5, 1.2, 0.58],
  [2, 0.8, 0.54],
  [3.5, 0.5, 0.62],
];
const FIRST_MORE: Stroke[][] = [
  [
    [0, 0.8, 0.6],
    [1, 0.4, 0.44],
    [2.5, 1.2, 0.6],
  ],
  [
    [0, 1.2, 0.62],
    [1.5, 0.8, 0.54],
    [2.5, 0.4, 0.42],
    [3, 0.8, 0.6],
  ],
];
const SECOND_MORE: Stroke[][] = [
  [
    [0.5, 0.9, 0.58],
    [1.5, 1.2, 0.54],
    [3.5, 0.5, 0.6],
  ],
  [
    [0, 0.4, 0.44],
    [0.5, 1.2, 0.58],
    [2, 1.2, 0.54],
  ],
];

/** Root, fifth, fifth, root: the walk of every bossa. */
function bass(b: Bar): Note[] {
  const next = rootOf(b.next.chord.bass, BASS);
  if (b.chords.length > 1)
    return put('bass', [
      ...b.chords.map((_, i) => ({
        at: i * 2,
        length: 1.4,
        pitch: rootAndFifth(b, i, BASS).root,
        velocity: 0.72,
      })),
      { at: 1.5, length: 0.45, pitch: rootOf(b.chords[1]!.chord.bass, BASS), velocity: 0.5 },
      { at: 3.5, length: 0.45, pitch: next, velocity: 0.54 },
    ]);
  const { root, fifth } = rootAndFifth(b, 0, BASS);
  const last = chance(b.random, 0.6) ? next : approach(next, b.scales[0]!, b.random);
  return put('bass', [
    { at: 0, length: 1.4, pitch: root, velocity: 0.74 },
    { at: 1.5, length: 0.45, pitch: fifth, velocity: 0.52 },
    { at: 2, length: 1.4, pitch: fifth, velocity: 0.66 },
    { at: 3.5, length: 0.45, pitch: last, velocity: 0.54 },
  ]);
}

function kit(b: Bar): Note[] {
  const first = b.step % 2 === 0;
  const turn = b.step === b.bars - 1;
  return [
    ...drums('drums', 'kick', 'o--- --.- o--- --.-', 0.8),
    ...drums('drums', 'rim', first ? 'x--- --x- ---- x---' : '---- x--- --x- ----', 0.8),
    ...drums(
      'tops',
      'shaker',
      pattern(b.random, 'x-.- o-.- x-.- o-.-', ['x-.- o-.- x-.- o-o-', 'x-.. o-.- x-.- o-.-']),
    ),
    ...(turn ? drums('tops', 'brush', '---- ---- --o- o-x-', 0.7) : []),
  ];
}

export const courtyard: Track = {
  id: 'courtyard',
  name: 'Courtyard',
  blurb: 'A light bossa with nylon guitar and flute. Good for choosing colours.',
  bpm: 126,
  beats: 4,
  key: majorKey('G'),
  loose: 0.008,
  voicing: { low: 52, high: 71, size: 4 },
  parts: {
    guitar: { instrument: 'nylon', level: -12, pan: -0.24, room: -13, voices: 10 },
    flute: { instrument: 'flute', level: -10.5, pan: 0.12, room: -8, echo: -20, voices: 2 },
    vibes: {
      instrument: 'vibes',
      level: -11,
      pan: 0.26,
      room: -10,
      tremolo: { rate: 5, depth: 0.2 },
    },
    pad: { instrument: 'warmPad', level: -27, room: -12 },
    bass: { instrument: 'upright', level: -13, room: -26, voices: 2 },
    drums: { instrument: 'kit', level: -7.5, pan: 0.1, room: -15, hushed: true },
    tops: { instrument: 'kit', level: -17, pan: 0.34, room: -18, hushed: true },
    air: { instrument: 'kit', level: -15, room: -12 },
  },
  trim: 0.8,
  space: 'room',
  echo: 1,
  sections: {
    intro: { chords: 'Gmaj9 | C69 | Gmaj9 | Am9 D13', tunes: [] },
    a: {
      chords: 'Gmaj9 | Gmaj9 | Bm7 | E7b9 | Am9 | D13 | Bm7 E7b9 | Am9 D13',
      tunes: [
        `-/.5 B4/1 D5/.5 F#5/1.5 E5/.5 | D5/2.5 -/1.5 | -/.5 A4/1 D5/.5 F#5/1.5 E5/.5 |
         F5/1.5 D5/.5 B4/1 G#4/1 | -/.5 A4/1 C5/.5 E5/1.5 D5/.5 | B4/2.5 -/.5 A4/1 |
         D5/1.5 B4/.5 G#4/1 B4/1 | C5/1.5 A4/.5 F#4/1 A4/1`,
        `D5/.5 B4/.5 A4/.5 B4/1 D5/.5 E5/1 | F#5/1 E5/.5 D5/1.5 -/1 |
         -/.5 D5/.5 F#5/.5 A5/1 F#5/.5 D5/1 | F5/.5 E5/.5 D5/.5 B4/1.5 -/1 |
         C5/1 -/.5 E5/.5 G5/.5 E5/.5 C5/1 | B4/.5 C5/.5 D5/.5 F#5/1.5 -/1 |
         A4/.5 B4/.5 D5/1 B4/.5 G#4/.5 F4/1 | E4/1 G4/.5 A4/.5 C5/1 -/1`,
      ],
    },
    b: {
      chords: 'Cmaj9 | F9#11 | Bm7 | E7b9 | A13 | A13 | Am9 | D9sus D7b9',
      tunes: [
        `G5/2 E5/1.5 D5/.5 | B4/3 -/1 | F#5/2 D5/1.5 B4/.5 | G#4/3 -/1 |
         -/.5 C#5/1 E5/.5 G5/1.5 F#5/.5 | E5/1.5 C#5/.5 B4/2 |
         -/.5 C5/1 E5/.5 G5/1 E5/1 | C5/2 Eb5/1 C5/1`,
      ],
    },
    rest: {
      chords: 'Gmaj9 | C69 | Gmaj9 | C69 | Am9 | D13 | Bm7 E7b9 | Am9 D13',
      tunes: [
        `-/4 | -/2.5 E5/.5 G5/1 | F#5/2 -/2 | -/2.5 E5/.5 D5/1 | C5/2 -/2 |
         -/1.5 F#4/.5 A4/.5 B4/.5 D5/1 | -/4 | -/4`,
      ],
    },
  },
  intro: ['intro'],
  loop: ['a', 'a', 'b', 'a', 'rest', 'a', 'b', 'rest'],

  play(b) {
    if (b.feel === 'hush')
      return [
        ...hold(b, 'pad', 1.4),
        ...comp(b, 'guitar', letRing(b, 0.56), { strum: 0.06 }),
        ...sing(b, 'vibes', 0.7),
        ...(b.rising ? [swell(b, 'air')] : []),
      ];
    const calm = b.feel === 'calm';
    const first = b.step % 2 === 0;
    const strokes = first
      ? pattern(b.random, FIRST, FIRST_MORE, 0.65)
      : pattern(b.random, SECOND, SECOND_MORE, 0.65);
    // The flute has the tune first; the vibraphone answers the next time.
    const onVibes = b.section === 'rest' || (b.section === 'a' && b.pass % 2 === 1);
    const lead = onVibes ? 'vibes' : 'flute';
    const early = b.section === 'intro' && b.step < 2;
    return [
      ...comp(b, 'guitar', strokes, { strum: 0.007, gain: calm ? 0.82 : 1 }),
      ...(early ? [] : bass(b)),
      ...(calm || early ? [] : kit(b)),
      ...(calm && b.step >= 4 ? [] : sing(b, calm ? 'vibes' : lead, calm ? 0.8 : 1)),
      ...(b.feel === 'lift' ? sing(b, onVibes ? 'flute' : 'vibes', 0.75) : []),
      ...(b.section === 'b' || b.feel === 'lift' ? hold(b, 'pad') : []),
    ];
  },
};
