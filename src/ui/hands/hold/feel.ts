import type { PhoneSpeakers } from '../../../audio';
import type { Facts } from '../../../design/engineering';
import { along, clamp, type Curve } from '../../../design/engineering/maths';
import { strainOf } from '../../../design/engineering/scores/speed';
import { paceOf } from '../../../design/engineering/typical';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../../design/worked';

/**
 * What a design is like in the hand. Everything that the screen of a held phone does follows from
 * these figures, and they follow from the parts that were chosen. Nothing here is slow: a slow phone is
 * one that shows few pictures a second and answers late, however quick the phone is that shows it.
 */
export interface Feel {
  /** Pixels along the long and the short side of the screen, as it lies. */
  along: number;
  across: number;
  /** Pictures a second in the menus and in a game, while it is cool. */
  frames: number;
  gameFrames: number;
  /** Milliseconds from a touch to the first picture that knows of it. */
  delay: number;
  /** Milliseconds to open something of ordinary size, and how many things stay open meanwhile. */
  opens: number;
  keeps: number;
  colours: {
    /** 1 is a colour as it is, less is washed out and more is louder than life. */
    strength: number;
    /** Light that comes through where the picture is black, 0 to 0.3. */
    black: number;
    /** How bright it looks beside other screens, about 0.7 to 1.1. */
    light: number;
    /** The few colours of early screens, mixed from neighbouring dots. */
    few: boolean;
  };
  heat: {
    /** Degrees at the back when it is cool and after a long game, and the share of its pace kept then. */
    from: number;
    to: number;
    held: number;
    /** Minutes of play until it is as warm as it gets. */
    minutes: number;
  };
}

/** Pictures a second that the slowest chips managed, for the pace they had. */
const MENUS = { each: 33, grows: 0.47 };
const GAMES = { each: 30, grows: 0.42 };
/** What the layer that feels a finger takes by itself, in milliseconds. */
const SENSOR: Curve = [
  [2007, 95],
  [2010, 72],
  [2013, 48],
  [2017, 30],
  [2021, 16],
  [2026, 8],
];
/** A film that has to be pressed waits until it is sure. */
const PRESSED = 60;
/** Milliseconds to read an app of ordinary size from the storage of a year. */
const READS: Curve = [
  [2007, 520],
  [2010, 330],
  [2014, 170],
  [2018, 70],
  [2026, 25],
];

export function feelOf(design: PhoneDesign): Feel {
  const f = factsOf(design);
  const { d, year, screen, resolution, chip, usual } = f;
  const { refresh, brightness, glass } = d.display;
  const pace = paceOf(chip);
  const strain = strainOf(f);
  // Too little memory for the year, and everything waits for everything.
  const tight = clamp(d.inside.ram / usual.ram, { min: 0.3, max: 1 }) ** 0.35;
  const frames = Math.round(
    Math.min(refresh, (MENUS.each * pace ** MENUS.grows * tight) / Math.max(1, strain) ** 0.8),
  );
  const gameFrames = Math.round(
    Math.min(
      refresh,
      (GAMES.each * chip.graphics ** GAMES.grows * tight) / Math.max(1, strain * 1.15) ** 0.8,
    ),
  );
  return {
    along: Math.round((resolution.across * screen.height) / screen.width),
    across: resolution.across,
    frames,
    gameFrames,
    delay: Math.round(
      along(year, ...SENSOR) + 2000 / frames + (glass === 'pressFilm' ? PRESSED : 0),
    ),
    opens: Math.round(along(year, ...READS) + 520 / (pace ** 0.62 * tight)),
    keeps: Math.round(
      clamp((1.6 + Math.max(0, year - 2008) * 0.28) * (d.inside.ram / usual.ram), {
        min: 1,
        max: 6,
      }),
    ),
    colours: coloursOf(f, brightness),
    heat: heatOf(f),
  };
}

const coloursOf = ({ panel, year }: Facts, nits: number): Feel['colours'] => ({
  strength: Number((0.42 + 0.72 * panel.colour).toFixed(2)),
  black: panel.kind === 'lcd' ? Number(((1 - panel.contrast) * 0.26).toFixed(3)) : 0,
  light: Number((0.6 + 0.4 * Math.log10(Math.max(nits, 100) / 100)).toFixed(2)),
  few: year < 2010,
});

const ROOM = 24;
const heatOf = ({ heat, body }: Facts): Feel['heat'] => ({
  from: ROOM + 1,
  to: heat.skin,
  held: heat.held,
  // A thin phone has less to warm through.
  minutes: Math.round(6 + body.thickness * 1.1),
});

/** The lowest and the highest note that each kind of speaker brings out, in hertz, and how loud it is. */
const SPEAKERS: Record<
  PhoneDesign['inside']['speakers'],
  { from: number; to: number; loud: number; rough: number }
> = {
  mono: { from: 620, to: 6000, loud: 0.8, rough: 0.28 },
  loud: { from: 430, to: 7000, loud: 1.35, rough: 0.6 },
  stereo: { from: 330, to: 11_000, loud: 1, rough: 0.1 },
  quad: { from: 170, to: 15_000, loud: 1.15, rough: 0 },
};
/** What the speakers of a design do to a song. Later ones of the same kind reach a little further. */
export function speakersOf({ inside: { speakers }, year }: PhoneDesign): PhoneSpeakers {
  const { from, to, loud, rough } = SPEAKERS[speakers];
  const later = clamp((year - 2007) / 19, { min: 0, max: 1 });
  return {
    kind: speakers,
    from: Math.round(from * (1 - 0.3 * later)),
    to: Math.round(to * (1 + 0.35 * later)),
    loud,
    rough: rough * (1 - 0.6 * later),
  };
}

/** How far a phone has warmed up after some minutes of hard work, 0 to 1. */
export const warmthAfter = (minutes: number, { minutes: full }: Feel['heat']) =>
  1 - Math.exp((-3 * minutes) / full);
/** Degrees at the back at a warmth. */
export const degreesAt = (warmth: number, { from, to }: Feel['heat']) =>
  from + (to - from) * warmth;
/** The share of its pace a phone keeps at a warmth. It slows down once it is more than half way. */
export const paceAt = (warmth: number, { held }: Feel['heat']) =>
  1 - (1 - held) * clamp((warmth - 0.45) / 0.45, { min: 0, max: 1 });
