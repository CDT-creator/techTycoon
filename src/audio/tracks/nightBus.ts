import { arpeggio, drums, hold, pattern, put, rootOf, sing, swell } from '../band';
import type { Bar, Note, Track } from '../score';
import { chance, majorKey } from '../theory';

const BASS = { centre: 41, low: 33 };

/** The arpeggio thins out and fills in again from one section to the next. */
const ARP_DENSITY = [0.62, 0.9, 0.45];
const BASSLINES = ['x--o --x- x--o --x-', 'x--o --x- x--- x-o-', 'x--o --x- x-o- --x-'];

function bass(b: Bar): Note[] {
  const root = rootOf(b.chords[0]!.chord.bass, BASS);
  const line = drums('bass', 'kick', pattern(b.random, BASSLINES[0]!, BASSLINES), 0.86);
  return line.map((n, i) => ({
    ...n,
    length: 0.42,
    pitch: i === line.length - 1 && chance(b.random, 0.28) ? root + 12 : root,
  }));
}

function kit(b: Bar): Note[] {
  const turn = b.step === b.bars - 1;
  const steady = b.feel === 'lift' || b.section === 'c';
  return [
    ...drums(
      'drums',
      'kick',
      steady
        ? 'X--- x--- X--- x---'
        : pattern(b.random, 'X--- --x- -oX- ----', ['X--- --x- --X- ---o']),
    ),
    ...drums('drums', 'clap', turn ? '---- x--- ---- x-.o' : '---- x--- ---- x---', 0.9),
    ...drums('tops', 'hat', pattern(b.random, 'o.x. o.x. o.x. o.x.', ['o.x. o.x. o.xo o.x.'])),
    ...(b.step % 2 ? drums('tops', 'open', '---- ---- ---- --o-') : []),
  ];
}

export const nightBus: Track = {
  id: 'night-bus',
  name: 'Night bus',
  blurb: 'Mellow synths and a steady beat, with city lights going past.',
  bpm: 98,
  beats: 4,
  key: majorKey('C'),
  loose: 0.005,
  voicing: { low: 53, high: 72, size: 4 },
  parts: {
    pad: { instrument: 'warmPad', level: -18, room: -12, duck: 0.45 },
    arp: {
      instrument: 'pluck',
      chorus: true,
      level: -12.5,
      pan: -0.28,
      room: -13,
      echo: -9,
      duck: 0.25,
      voices: 6,
    },
    lead: { instrument: 'lead', level: -11, pan: 0.1, room: -10, echo: -11, voices: 2 },
    glass: { instrument: 'glass', level: -15, pan: 0.32, room: -7, echo: -10 },
    bass: { instrument: 'synthBass', level: -10.5, duck: 0.3, voices: 2 },
    drums: { instrument: 'kit', level: -14.5, room: -20, hushed: true },
    tops: { instrument: 'kit', level: -12.5, pan: 0.18, room: -22, hushed: true },
    air: { instrument: 'kit', level: -13, room: -10 },
  },
  trim: 0.1,
  space: 'hall',
  echo: 0.75,
  wobble: 0.12,
  sections: {
    intro: { chords: 'Fmaj9 | G6 | Am9 | Em7', tunes: [] },
    a: {
      chords: 'Fmaj9 | G6 | Am9 | Em7 | Fmaj9 | G6 | Cmaj9 | Cmaj9',
      tunes: [
        `-/1 C5/.5 E5/.5 G5/1.5 E5/.5 | D5/1.5 B4/.5 D5/2 | -/1 C5/.5 E5/.5 B5/1.5 A5/.5 |
         G5/1.5 E5/.5 D5/2 | -/1 C5/.5 E5/.5 G5/1 A5/1 | B5/1.5 G5/.5 E5/1 D5/1 |
         E5/3 D5/.5 C5/.5 | B4/2 -/2`,
        `A4/1 C5/.5 E5/1 C5/.5 G5/1 | D5/2 -/1 B4/.5 D5/.5 | C5/1 E5/.5 G5/1 E5/.5 B5/1 |
         G5/2 -/2 | A5/1 G5/.5 E5/1 C5/.5 E5/1 | D5/1.5 E5/.5 G5/2 | E5/2 G5/1 D5/1 | B4/2 -/2`,
      ],
    },
    b: {
      chords: 'Dm9 | G13sus | Em7 | Am9 | Dm9 | Fmaj9 | G9sus | G9sus',
      tunes: [
        `F5/1 E5/.5 C5/2.5 | -/.5 A4/.5 C5/.5 E5/.5 D5/2 | G5/1 E5/.5 D5/2.5 |
         -/.5 B4/.5 C5/.5 E5/.5 G5/2 | A5/1 F5/.5 E5/2.5 | -/.5 E5/.5 G5/.5 A5/.5 C6/2 |
         A5/1.5 G5/.5 D5/2 | F5/1 D5/1 C5/1 A4/1`,
      ],
    },
    c: {
      chords: 'Abmaj9 | Abmaj9 | Bb69 | Bb69 | Cadd9 | Cadd9 | G9sus | G9sus',
      tunes: [
        `Eb5/3 G5/1 | C5/3 -/1 | D5/3 F5/1 | G5/3 -/1 | E5/3 G5/1 | D5/3 -/1 |
         -/2 D5/1 F5/1 | A5/2 G5/2`,
      ],
    },
  },
  intro: ['intro', 'intro'],
  loop: ['a', 'b', 'a', 'c', 'a', 'b', 'c', 'a'],

  play(b) {
    const run = (gain: number, density: number) =>
      arpeggio(b, 'arp', {
        step: 0.25,
        shape: [0, 2, 4, 1, 3, 5],
        length: 0.24,
        up: 12,
        gain,
        density,
      });
    if (b.feel === 'hush')
      return [
        ...hold(b, 'pad', 1.25),
        ...arpeggio(b, 'glass', {
          step: 0.5,
          shape: [0, 2, 4, 1, 3, 5],
          length: 1.5,
          up: 12,
          density: 0.85,
        }),
        ...(b.rising ? [...run(0.7, 1), swell(b, 'air')] : []),
      ];
    if (b.feel === 'calm')
      return [
        ...hold(b, 'pad', 1.1),
        ...run(0.6, 0.45),
        ...put('bass', [
          { at: 0, length: 3, pitch: rootOf(b.chords[0]!.chord.bass, BASS), velocity: 0.5 },
        ]),
        ...(b.step < 4 ? sing(b, 'glass', 0.8) : []),
      ];
    const opening = b.section === 'intro';
    const early = opening && b.pass === 0;
    return [
      ...hold(b, 'pad', b.section === 'c' ? 1.2 : 1),
      ...run(early ? 0.55 + b.step * 0.1 : 0.85, opening ? 0.9 : ARP_DENSITY[b.pass % 3]!),
      ...(early ? [] : bass(b)),
      ...(early ? [] : kit(b)),
      ...sing(b, 'lead'),
      ...(b.feel === 'lift' || b.section === 'c' ? sing(b, 'glass', 0.8, 12) : []),
    ];
  },
};
