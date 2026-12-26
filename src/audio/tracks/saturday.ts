import { arpeggio, drums, harmonise, hold, pattern, put, rootAndFifth, sing, swell } from '../band';
import type { Bar, Note, Track } from '../score';
import { chance, majorKey } from '../theory';

const BASS = { centre: 40, low: 33 };

/** Thumb and fingers: the low string keeps time while the others roll over it. */
function picking(b: Bar, gain: number): Note[] {
  return b.chords.flatMap((c, i) => {
    const v = b.voicings[i]!;
    const shape = chance(b.random, 0.65) ? [0, 2, 1, 3, 0, 2, 3, 1] : [0, 3, 1, 2, 0, 3, 2, 1];
    return put(
      'guitar',
      shape.slice(0, c.length * 2).map((n, k) => ({
        at: c.at + k * 0.5,
        length: k % 4 === 0 ? 1.8 : 1.1,
        pitch: v[n % v.length]!,
        velocity: (k % 4 === 0 ? 0.62 : k % 2 === 0 ? 0.54 : 0.46) * gain,
      })),
    );
  });
}

function bass(b: Bar): Note[] {
  return b.chords.flatMap((c, i) => {
    const { root, fifth } = rootAndFifth(b, i, BASS);
    if (c.length < 4) return put('bass', [{ at: c.at, length: 1.7, pitch: root, velocity: 0.7 }]);
    return put('bass', [
      { at: 0, length: 1.7, pitch: root, velocity: 0.74 },
      { at: 2, length: 1.2, pitch: fifth, velocity: 0.62 },
      ...(chance(b.random, 0.45) ? [{ at: 3.5, length: 0.45, pitch: root, velocity: 0.46 }] : []),
    ]);
  });
}

function kit(b: Bar): Note[] {
  const turn = b.step === b.bars - 1;
  return [
    ...drums('drums', 'kick', pattern(b.random, 'x--- ---- x--- ----', ['x--- ---- x-o- ----'])),
    ...drums('drums', 'snap', '---- x--- ---- x---', 0.85),
    ...drums('tops', 'shaker', pattern(b.random, 'x.o. x.o. x.o. x.o.', ['x.o. x.o. x.oo x.o.'])),
    ...(turn ? drums('drums', 'brush', '---- ---- --.o -ox-', 0.8) : []),
  ];
}

export const saturday: Track = {
  id: 'saturday-workshop',
  name: 'Saturday workshop',
  blurb: 'Fingerpicked guitar and marimba. Sunny, unhurried and a little cheeky.',
  bpm: 104,
  beats: 4,
  key: majorKey('A'),
  swing: { unit: 0.25, amount: 0.54 },
  loose: 0.008,
  voicing: { low: 52, high: 71, size: 4 },
  parts: {
    guitar: { instrument: 'nylon', level: -9.5, pan: -0.22, room: -12, voices: 10 },
    marimba: { instrument: 'marimba', level: -8, pan: 0.2, room: -11, echo: -20 },
    flute: { instrument: 'flute', level: -12, pan: 0.05, room: -8, voices: 2 },
    glass: { instrument: 'glass', level: -17, pan: 0.36, room: -8 },
    pad: { instrument: 'airPad', level: -26, room: -10 },
    bass: { instrument: 'upright', level: -12, room: -26, voices: 2 },
    drums: { instrument: 'kit', level: -14.5, room: -16, hushed: true },
    tops: { instrument: 'kit', level: -19, pan: -0.34, room: -18, hushed: true },
    air: { instrument: 'kit', level: -15, room: -10 },
  },
  trim: 0.7,
  space: 'room',
  echo: 0.75,
  sections: {
    intro: { chords: 'Aadd9 | Dadd9 | Aadd9 | E7sus', tunes: [] },
    a: {
      chords: 'Aadd9 | E/G# | F#m7 | Dadd9 | Aadd9 | E/G# | Dadd9 | E7sus E',
      tunes: [
        `E5/.5 C#5/.5 B4/.5 C#5/1 -/.5 E5/1 | F#5/.5 E5/.5 B4/1.5 -/1.5 |
         E5/.5 C#5/.5 A4/.5 C#5/1 -/.5 F#5/1 | E5/.5 D5/.5 A4/1.5 -/1.5 |
         E5/.5 C#5/.5 B4/.5 C#5/1 -/.5 A5/1 | G#5/1 E5/.5 B4/1.5 -/1 |
         F#5/1 E5/.5 D5/.5 A4/1 D5/1 | B4/2 G#4/1 B4/1`,
        `-/1 A4/.5 C#5/.5 E5/1 C#5/1 | B4/1.5 E5/.5 G#5/1 -/1 | -/1 A4/.5 C#5/.5 F#5/1 E5/1 |
         D5/1.5 E5/.5 A4/1 -/1 | -/1 C#5/.5 E5/.5 A5/1 E5/1 | G#5/1.5 F#5/.5 E5/1 B4/1 |
         D5/1 F#5/.5 E5/.5 D5/1 A4/1 | B4/1 A4/1 G#4/1 -/1`,
      ],
    },
    b: {
      chords: 'Bm7 | E | C#m7 | F#m7 | Bm7 | Dadd9 | E7sus | E',
      tunes: [
        `D5/1 F#5/1 A5/1.5 F#5/.5 | G#5/2 E5/1 B4/1 | C#5/1 E5/1 G#5/1.5 E5/.5 |
         F#5/2 C#5/1 A4/1 | B4/1 D5/1 F#5/1.5 E5/.5 | D5/1 F#5/1 A5/2 |
         B5/1.5 A5/.5 E5/2 | G#5/1 F#5/.5 E5/.5 B4/2`,
      ],
    },
    c: {
      chords: 'Fmaj9 | G6 | Aadd9 | Aadd9 | Dmaj9 | Dm6 | Aadd9 | E7sus',
      tunes: [
        `C5/2 E5/1 G5/1 | B5/2 G5/1 D5/1 | C#5/1.5 E5/.5 A5/2 | -/4 | F#5/2 E5/1 C#5/1 |
         F5/2 D5/1 B4/1 | C#5/1.5 B4/.5 A4/2 | -/2 B4/1 D5/1`,
      ],
    },
  },
  intro: ['intro'],
  loop: ['a', 'a', 'b', 'a', 'c', 'a', 'b', 'c'],

  play(b) {
    if (b.feel === 'hush')
      return [
        ...hold(b, 'pad', 1.6),
        ...picking(b, 0.75),
        ...arpeggio(b, 'glass', {
          step: 1,
          shape: [2, 3, 1, 4],
          length: 1.5,
          up: 12,
          density: 0.8,
        }),
        ...(b.rising ? [swell(b, 'air')] : []),
      ];
    const calm = b.feel === 'calm';
    const early = b.section === 'intro' && b.step < 2;
    const big = b.section === 'c' || b.feel === 'lift';
    // The marimba leads; the flute takes the longer lines of the middle section.
    const flute = b.section === 'b' || b.section === 'c';
    return [
      ...picking(b, calm ? 0.85 : 1),
      ...(early ? [] : bass(b)),
      ...(calm || early ? [] : kit(b)),
      ...(calm && b.step >= 4 ? [] : sing(b, flute ? 'flute' : 'marimba', calm ? 0.8 : 1)),
      ...(b.section === 'b' || b.pass > 2 ? harmonise(b, 'marimba', 0.6) : []),
      ...(big ? sing(b, 'glass', 0.8, 12) : []),
      ...(flute || b.feel === 'lift' || calm ? hold(b, 'pad') : []),
    ];
  },
};
