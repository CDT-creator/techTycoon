import type { PhoneDesign } from '../../types';
import { along, type Curve } from '../maths';
import type { Facts } from '../measure';
import { type Points, together } from './tally';

/** Something people love in one year and are tired of in another. */
interface Habit {
  points: Curve;
  liked: string;
  /** What they say once it costs points. */
  tired?: string;
}
type Details = PhoneDesign['details'];

// prettier-ignore
const KEYS: Record<Details['sideKey'], Habit> = {
  none: { points: [[2007, 0]], liked: '' },
  mute: {
    points: [[2007, 4], [2016, 4], [2022, 2]],
    liked: 'The mute switch works without looking.',
  },
  action: {
    points: [[2017, 4], [2020, 5]],
    liked: 'The action key opens whatever you choose.',
  },
  camera: { points: [[2007, 4]], liked: 'It has a proper camera key.' },
  both: {
    points: [[2007, 6]],
    liked: 'There is a key for the camera and another for anything you like.',
  },
};

const HOME = 'One press of the button always leads home.';
/** Fingers wanted real keys at first. Ten years later they wanted the space back. */
// prettier-ignore
const BUTTONS: Record<PhoneDesign['front']['button'], Habit> = {
  keys: {
    points: [[2007, 6], [2010, 4], [2013, 0], [2016, -5]],
    liked: 'Real keys take a call without a look.',
    tired: 'The call keys take room from the screen.',
  },
  trackball: {
    points: [[2007, 5], [2011, 1], [2014, -4]],
    liked: 'The trackball lands on small links that a thumb misses.',
    tired: 'The trackball belongs in a museum.',
  },
  arrows: {
    points: [[2007, 5], [2010, 2], [2013, -2], [2016, -5]],
    liked: 'The arrow ring walks through any menu with one thumb.',
    tired: 'The arrow ring takes a step where a finger would have swept.',
  },
  letters: {
    points: [[2007, 9], [2010, 7], [2013, 1], [2016, -5]],
    liked: 'A key for every letter, and nobody looks down to find one.',
    tired: 'The keyboard keeps a third of the front from the screen.',
  },
  round: { points: [[2007, 3], [2016, 3], [2019, 0]], liked: HOME },
  pill: { points: [[2010, 3], [2016, 3], [2019, 0]], liked: HOME },
  touch: { points: [[2009, 1], [2016, 1], [2019, 0]], liked: 'The touch keys light up where a thumb looks for them.' },
  none: {
    points: [[2009, -4], [2014, -1], [2016, 0]],
    liked: 'Swipes do the work of a button.',
    tired: 'With no button on the front, people have to learn swipes.',
  },
};
/** On a screen this large, in inches, a thumb hits every link by itself. */
const LARGE = 3;

// prettier-ignore
const PORTS: Record<Details['port'], Habit> = {
  barrel: {
    points: [[2007, 0], [2009, -4], [2017, -8]],
    liked: 'The round charger is hard to break and easy to find in the dark.',
    tired: 'Owners carry the round charger everywhere, because nothing else fits.',
  },
  mini: {
    points: [[2007, 1], [2010, -2], [2016, -6]],
    liked: 'The mini plug takes the cable of any camera.',
    tired: 'Nobody has a cable for the mini plug any more.',
  },
  micro: {
    points: [[2008, 2], [2016, 2], [2018, -3], [2025, -7]],
    liked: 'Every desk has a cable for the micro plug.',
    tired: 'The micro plug only goes in one way up, and people have forgotten which.',
  },
  reversible: {
    points: [[2015, 3]],
    liked: 'The two-way plug goes in first time and carries everything.',
  },
  magnetic: {
    points: [[2013, 4], [2020, 1]],
    liked: 'The magnetic plug lets go before the phone falls.',
  },
  none: { points: [[2019, -4]], liked: '', tired: 'Without a port, a flat battery needs a pad.' },
};

function worth(year: number, { points, liked, tired }: Habit): Points {
  const n = along(year, ...points);
  return [n, n < 0 && tired ? tired : liked];
}
export const portOf = ({ d, year }: Facts) => worth(year, PORTS[d.details.port]);
function buttonOf({ d, year, screen }: Facts): Points {
  const { button } = d.front;
  const [points, text] = worth(year, BUTTONS[button]);
  if (button === 'trackball' && points > 0 && screen.diagonal >= LARGE) return [0, ''];
  return [points, text];
}

/** The keys at the side and the button on the front. */
export const keysOf = (f: Facts): Points =>
  together([buttonOf(f), worth(f.year, KEYS[f.d.details.sideKey])]) ?? [
    0,
    'It has the usual keys and no more.',
  ];

// prettier-ignore
const CARD: Habit = {
  points: [[2007, 4], [2012, 3], [2018, 2], [2026, 1]],
  liked: 'A card adds songs and photos for the price of a lunch.',
};
// prettier-ignore
const OPEN_BACK: Habit = {
  points: [[2007, 3], [2012, 3], [2016, 2], [2026, 2]],
  liked: 'The back clips off, and a full battery goes in.',
};
// prettier-ignore
const RADIO: Habit = {
  points: [[2007, 3], [2012, 2], [2020, 1]],
  liked: 'It plays the radio, and that costs nobody anything.',
};
/** Whoever has one or two of these hardly misses the third. */
const PLENTY = 6;
/** What an owner can put into it, and what it picks up for nothing. */
export function addedOf({ d: { details, inside }, year }: Facts): Points | false {
  const all = together([
    ...(details.cardSlot ? [worth(year, CARD)] : []),
    ...(details.openBack ? [worth(year, OPEN_BACK)] : []),
    // Without the cord of the headphones it hears nothing.
    ...(inside.fmRadio && details.headphone ? [worth(year, RADIO)] : []),
  ]);
  return all ? [Math.min(PLENTY, all[0]), all[1]] : false;
}
