import { arpeggio, drums, hold, put, rootOf, sing, swell } from '../band';
import type { Bar, Note, Track } from '../score';
import { chance, majorKey } from '../theory';

const LOW = { centre: 40, low: 35 };

/** Long low notes, played again only when the chord changes. */
function ground(b: Bar): Note[] {
  const { chord } = b.chords[0]!;
  return put('low', [{ at: 0, length: b.beats, pitch: rootOf(chord.bass, LOW), velocity: 0.6 }]);
}

/** Single glass notes that drift past in threes against the beat. */
const drift = (b: Bar, gain: number, density: number) =>
  arpeggio(b, 'glass', {
    step: 0.5,
    shape: [3, 1, 4, 2, 5, 0],
    length: 2,
    up: 12,
    gain,
    density,
  });

/** A soft wooden pulse that keeps the middle of the piece walking. */
const pulse = (b: Bar, gain: number) =>
  arpeggio(b, 'wood', { step: 0.5, shape: [0, 2, 1, 3, 2, 1, 3, 2], length: 0.5, gain });

export const clearDesk: Track = {
  id: 'clear-desk',
  name: 'Clear desk',
  blurb: 'Open, airy and slow. Room to think about one thing at a time.',
  bpm: 68,
  beats: 4,
  key: majorKey('D'),
  loose: 0.014,
  voicing: { low: 54, high: 74, size: 4 },
  parts: {
    pad: { instrument: 'airPad', level: -18.5, room: -9 },
    low: { instrument: 'sub', level: -12.5 },
    piano: { instrument: 'piano', level: -9.5, room: -7, echo: -15 },
    glass: { instrument: 'glass', level: -14, pan: 0.3, room: -5, echo: -8 },
    wood: { instrument: 'marimba', level: -13.5, pan: -0.32, room: -8, echo: -13 },
    tops: { instrument: 'kit', level: -18, pan: 0.2, room: -14, hushed: true },
    air: { instrument: 'kit', level: -14, room: -8 },
  },
  trim: 1.2,
  space: 'hall',
  echo: 1.5,
  wobble: 0.16,
  sections: {
    intro: { chords: 'Dmaj9 | Dmaj9 | Gmaj9#11 | Gmaj9#11', tunes: [] },
    a: {
      chords: 'Dmaj9 | Dmaj9 | Gmaj9#11 | Gmaj9#11 | Bm11 | Bm11 | A9sus | A9sus',
      tunes: [
        `-/1 F#5/1.5 E5/.5 C#5/1 | A4/2.5 -/1.5 | -/1 F#5/1.5 E5/.5 D5/1 | B4/2.5 -/1.5 |
         -/1 D5/1.5 E5/.5 F#5/1 | A5/1.5 F#5/.5 E5/2 | -/1 E5/1.5 D5/.5 B4/1 | A4/2.5 -/1.5`,
        `-/2 A5/1 F#5/1 | E5/2.5 -/1.5 | -/2 F#5/1 D5/1 | C#5/1 B4/2 -/1 |
         -/2 F#5/1 D5/1 | E5/1 F#5/2 -/1 | -/2 G5/1 E5/1 | D5/1 E5/2 -/1`,
      ],
    },
    b: {
      chords: 'Em9 | Em9 | Gmaj9 | Gmaj9 | F#m7 | Bm9 | Em9 | A9sus',
      tunes: [
        `G5/2 F#5/1 D5/1 | B4/3 -/1 | -/1 B4/1 D5/1 F#5/1 | A5/3 -/1 |
         -/1 A5/1 E5/1 C#5/1 | D5/2 C#5/1 A4/1 | G4/1 B4/1 D5/1 F#5/1 | E5/3 -/1`,
      ],
    },
    c: {
      chords: 'Bbmaj9#11 | Bbmaj9#11 | C69 | C69 | Dadd9 | Dadd9 | Gmaj9 | A9sus',
      tunes: [
        `-/1 D5/1 F5/1 A5/1 | E5/3 -/1 | -/1 E5/1 G5/1 A5/1 | D5/3 -/1 |
         -/1 F#5/1 A5/1 E5/1 | F#5/3 -/1 | -/2 D5/1 F#5/1 | E5/3 -/1`,
      ],
    },
  },
  intro: ['intro'],
  loop: ['a', 'a', 'b', 'c', 'a', 'b', 'a', 'c'],

  play(b) {
    const again = b.step % 2 === 0;
    const base = [...hold(b, 'pad', b.section === 'c' ? 1.12 : 1), ...ground(b)];
    if (b.feel === 'hush')
      return [...hold(b, 'pad', 1.1), ...drift(b, 1, 0.9), ...(b.rising ? [swell(b, 'air')] : [])];
    if (b.feel === 'calm')
      return [
        ...base,
        ...(again || b.step > 5 ? sing(b, 'piano', 0.75) : []),
        ...drift(b, 0.7, 0.25),
      ];
    const walking = b.section === 'b' || b.section === 'c' || b.pass > 1;
    const lift = b.feel === 'lift';
    return [
      ...base,
      ...sing(b, 'piano', 1),
      ...drift(b, lift ? 1 : 0.8, b.section === 'intro' ? 0.7 : lift ? 0.85 : 0.42),
      ...(walking || lift ? pulse(b, b.section === 'c' || lift ? 1 : 0.8) : []),
      ...(lift ? sing(b, 'glass', 0.9, 12) : []),
      ...((walking && b.section !== 'a') || lift
        ? drums(
            'tops',
            'shaker',
            chance(b.random, 0.7) ? 'o-.- x-.- o-.- x-.-' : 'o-.- x-.- o-.. x-.-',
          )
        : []),
    ];
  },
};
