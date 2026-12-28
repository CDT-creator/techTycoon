import type { PhoneDesign } from '../../types';
import { along, total } from '../maths';
import type { Facts } from '../measure';
import { networkOf, satellite } from '../network';
import type { Score } from '../types';
import { say } from '../words';
import { addedOf, keysOf, portOf } from './habits';
import { type Points, tally } from './tally';

const UNLOCK: Record<PhoneDesign['inside']['unlock'], Points> = {
  pin: [0, 'It opens with a code, and nothing quicker.'],
  home: [11, 'The fingerprint reader in the home button is quick and easy to find.'],
  rear: [10, 'The fingerprint reader sits where your finger already rests.'],
  side: [10, 'The power key reads your fingerprint in one press.'],
  underScreen: [13, 'It reads your fingerprint through the screen.'],
  face: [14, 'It opens as soon as you look at it.'],
  faceAndUnder: [17, 'It opens with a face or a fingerprint, whichever is easier.'],
};
/** What each thing in the box is worth to a buyer. */
const GIFTS: Record<string, number> = {
  cable: 2,
  cableBraided: 3,
  charger: 3,
  chargerFast: 5,
  chargerDesk: 5,
  guide: 0.5,
  letter: 0.5,
  simPin: 0.5,
  earphones: 3,
  earbuds: 6,
  adapter: 1,
  caseClear: 2,
  caseLeather: 4,
  screenFilm: 1,
  cloth: 0.5,
  stickers: 0.5,
  postcards: 0.5,
  poster: 0.5,
  pin: 0.5,
  strap: 1,
  stand: 1.5,
  toteBag: 1.5,
  memoryCard: 2,
};

/** What it takes to use the phone. Everything else is a present. */
const NEEDED = /^(cable|charger|guide|simPin)/;

/** Share of the signal that gets out, 0 to 1. */
const signalOf = (f: Facts) =>
  1 -
  (1 - f.back.radio) * 0.5 -
  (f.frame.radio < 0.5 ? (f.d.details.antennaLines ? 0.05 : 0.3) : 0);

const COUNTS = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
/** What the promise of new versions and repairs to the system is worth. Companies ask for it first. */
function supportOf({ support, usual, year }: Facts): Points {
  const more = support - usual.support;
  const time = support === 1 ? 'One year' : `${COUNTS[support - 2]!} years`;
  return [
    along(more, [-4, -10], [-2, -6], [-1, -3], [0, 0], [1, 4], [2, 7], [3, 9]),
    say(
      more,
      [
        0.7,
        `${time} of support is more than most phones promise in ${year}. Companies buy on that.`,
      ],
      [-0.7, `${time} of support is what buyers expect in ${year}.`],
      [
        -9,
        `${time} of support is short for ${year}, so companies will not buy it for their staff.`,
      ],
    ),
  ];
}

/** What a phone gains with a charger, cable and gifts, up to 10 points. */
function boxOf(f: Facts): Points {
  const { contents } = f.d.box;
  const worth = Math.min(10, total(contents.map((id) => GIFTS[id] ?? 0)));
  const plug = contents.some((id) => id.startsWith('charger'));
  if (!plug && f.year < 2020 && f.d.inside.charge > 0)
    return [Math.min(worth, 2) - 4, 'There is no charger in the box.'];
  return [
    worth,
    say(
      worth,
      [
        7,
        contents.every((id) => NEEDED.test(id))
          ? 'Everything you need is in the box, a quick charger included.'
          : 'The box is generous, with presents worth keeping.',
      ],
      [4, 'Everything you need is in the box.'],
      [1.5, 'The box holds the basics and no more.'],
      [0, 'There is almost nothing in the box but the phone.'],
    ),
  ];
}

export function extrasScore(f: Facts): Score {
  const { d, year, modem, usual } = f;
  const { speakers, haptics, unlock, nfc, infrared } = d.inside;
  const { headphone, simTray, stylus } = d.details;
  const socket = headphone
    ? along(year, [2015, 4], [2018, 5], [2024, 2])
    : along(year, [2015, -7], [2019, 0]);
  const loud = {
    mono: along(year, [2007, 11], [2012, 11], [2018, 6], [2026, 2]),
    loud: along(year, [2007, 13], [2012, 12.5], [2018, 7.5], [2026, 3]),
    stereo: along(year, [2012, 19], [2020, 13], [2026, 11]),
    quad: 18,
  }[speakers];
  const voices = {
    mono: 'One speaker',
    loud: 'One loud speaker',
    stereo: 'Stereo speakers',
    quad: 'Four speakers',
  }[speakers];
  const signal = signalOf(f);
  // A remote control was a party trick until every television had an app.
  const remote = infrared ? along(year, [2018, 3], [2021, 1]) : 0;
  const [unlockPoints, unlockText] = UNLOCK[unlock];
  const reach = modem.generation - usual.generation;
  return tally([
    [
      loud + socket,
      headphone
        ? `${voices} and a headphone socket cover music well.`
        : year < 2017
          ? `${voices}, but no headphone socket.`
          : speakers === 'mono' || speakers === 'loud'
            ? 'One speaker sounds thin, and a hand covers it.'
            : `${voices} fill a small room.`,
    ],
    {
      none: [0, 'It cannot buzz, so silent mode means missed calls.'],
      basic: [along(year, [2007, 7], [2016, 5], [2026, 2]), 'The buzz is loud and simple.'],
      precise: [10, 'Typing feels crisp, with a precise tap for each key.'],
    }[haptics] as Points,
    unlock === 'pin'
      ? [along(year, [2007, 7], [2013, 7], [2016, 1], [2026, -4]), unlockText]
      : [unlockPoints, unlockText],
    nfc
      ? [
          along(year, [2007, 4], [2014, 8]) + remote,
          infrared ? 'It pays in shops and works as a remote control.' : 'It can pay in shops.',
        ]
      : [
          along(year, [2014, 0], [2020, -5]) + remote,
          infrared
            ? 'It works as a remote control, but cannot pay in shops.'
            : 'It cannot pay in shops.',
        ],
    keysOf(f),
    stylus &&
      (f.glass.id === 'paperGlass'
        ? [14, 'The stylus writes on glass that feels like paper.']
        : f.glass.id === 'pressFilm'
          ? [14, 'The stylus writes on the press film as fine as a pencil.']
          : [9, 'The stylus is there for notes and drawing.']),
    addedOf(f),
    portOf(f),
    year >= 2018 &&
      simTray && [
        along(year, [2018, 3], [2024, 0]),
        'A SIM card goes in and out, which travellers still ask for.',
      ],
    [
      along(reach, [-2, -6], [-1, 2], [0, 11], [0.5, 14], [1, 15]) - (1 - signal) * 16,
      signal < 0.72
        ? `${modem.name} is let down by a body that blocks the signal.`
        : {
            ahead: `${modem.name} is ahead of most phones of ${year}.`,
            expected: `${modem.name} is what buyers expect in ${year}.`,
            behind: `${modem.name} is a step behind in ${year}.`,
            slow: `${modem.name} is slow for ${year}.`,
          }[networkOf(modem, usual.generation)],
    ],
    satellite(modem) && [3, 'It can send a message where there is no network at all.'],
    supportOf(f),
    boxOf(f),
  ]);
}
