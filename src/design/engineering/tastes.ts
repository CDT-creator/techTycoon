import { marketOf } from '../buyers';
import type { BuyerId } from '../types';
import { along, type Curve, share } from './maths';
import type { Facts } from './measure';
import { dropsOf } from './scores/hand';
import type { Taste } from './types';
import { grams, percent, thousands } from './words';

type Likes = [effect: number, text: string][];

/** A sound margin starts at this many times what a phone costs to make. */
export const LEAST_MARKUP = 1.7;
/**
 * Points of Fit for a phone that is dearer than their purse by some share of it. The first tenth
 * takes half of them, because a price they cannot pay is a no long before it is absurd.
 */
const TOO_DEAR: Curve = [
  [0, 0],
  [0.1, -0.6],
  [0.5, -1.2],
];
/** Below this a taste is not worth a sentence. */
const FELT = 0.02;

/** The one thing every group minds: a phone that cannot be sold for what they have. */
function purse(f: Facts, cost: number, id: BuyerId): Likes {
  const [, most] = marketOf(id, f.year).price;
  const least = cost * LEAST_MARKUP;
  return [
    [
      along(least / most - 1, ...TOO_DEAR),
      `It has to sell for $${thousands(least)}, and they stop at $${thousands(most)}.`,
    ],
  ];
}

const students = (f: Facts): Likes => {
  const { d, year } = f;
  const reused = [f.back, f.frame, f.glass].some(({ id }) => /^(recycled|plant)/.test(id));
  return [
    [
      d.details.headphone ? along(year, [2007, 0.04], [2017, 0.12]) : 0,
      'The earphones from the market stall fit straight in.',
    ],
    [
      d.inside.speakers === 'mono' ? 0 : 0.05,
      'It is loud enough for a kitchen with six people in it.',
    ],
    [
      d.details.cardSlot ? along(year, [2007, 0.07], [2014, 0.05], [2020, 0]) : 0,
      'Mina keeps every record she owns on one card.',
    ],
    [
      0.12 * share((dropsOf(f).level - f.usual.toughness) / 0.2),
      'It will fall down the stairs, and it will still work.',
    ],
    [
      reused ? along(year, [2015, 0], [2019, 0.08]) : 0,
      'It used to be something else, and Mina likes that.',
    ],
  ];
};

const everyday = (f: Facts): Likes => {
  const { year, weight } = f;
  const { water, nfc, fmRadio } = f.d.inside;
  return [
    [
      water === 'ip67' || water === 'ip68' ? along(year, [2013, 0.12], [2026, 0.08]) : 0,
      'It has been in the washing-up, and nobody said a word.',
    ],
    [nfc ? along(year, [2013, 0], [2016, 0.06]) : 0, 'It pays for the shopping.'],
    [fmRadio ? along(year, [2007, 0.04], [2014, 0]) : 0, 'It has the football on, for nothing.'],
    [-0.4 * share((weight - 200) / 60), `At ${grams(weight)}, Tom feels it in his shirt pocket.`],
  ];
};

const creators = (f: Facts): Likes => {
  const { d, year, chip, usual, frame, back, selfie } = f;
  const fine = (frame.feel + back.feel) / 2 - usual.feel;
  const cores = year < 2012 ? 0 : chip.multi / usual.best.multi;
  const plain = 1 - selfie.quality / Math.max(1, usual.best.selfie / 2);
  return [
    [d.details.stylus ? 0.18 : 0, 'Ayo draws on it, and not only on trains.'],
    [
      { mono: 0, loud: 0, stereo: 0.04, quad: 0.08 }[d.inside.speakers],
      'A film can be cut to music without headphones.',
    ],
    [0.14 * share((fine - 0.05) / 0.12), 'People ask what it is made of.'],
    [
      0.12 * share((cores - 0.8) / 0.2),
      `The ${chip.name} exports a film before the coffee is ready.`,
    ],
    [
      -0.15 * share(plain) * share((year - 2010) / 4),
      'The front camera is not good enough to make a film with.',
    ],
  ];
};

const power = (f: Facts): Likes => {
  const { d, year, chip, usual, heat } = f;
  const quick = share((d.display.refresh / usual.refresh - 1) / 0.25);
  const graphics = share((chip.graphics / usual.best.graphics - 0.75) / 0.25);
  const { sideKey } = d.details;
  return [
    [
      graphics * (year < 2018 ? 0.1 : 0.06 + 0.12 * quick),
      `The ${chip.name} draws every frame that Rhys can see.`,
    ],
    [
      -0.6 * share((0.95 - heat.held) / 0.3),
      `It slows to ${percent(heat.held)} when it is warm, and Rhys measures that.`,
    ],
    [
      { mono: 0, loud: 0, stereo: 0.05, quad: 0.1 }[d.inside.speakers],
      'You can hear where the footsteps come from.',
    ],
    [
      d.details.openBack ? along(year, [2007, 0.08], [2014, 0.05], [2018, 0]) : 0,
      'Rhys charges one battery while he empties the other.',
    ],
    [sideKey === 'action' || sideKey === 'both' ? 0.05 : 0, 'The spare key becomes a trigger.'],
  ];
};

const business = (f: Facts): Likes => {
  const { d, year, support, usual, cooling } = f;
  const { unlock, water } = d.inside;
  const longer = support - usual.support;
  return [
    [
      Math.min(0.24, Math.max(-0.24, longer * 0.1)),
      longer > 0
        ? 'The promise outlives the contract, so the firm can sign.'
        : 'The updates stop before the contract does.',
    ],
    [
      d.front.button === 'keys' ? along(year, [2007, 0.16], [2011, 0.12], [2014, 0]) : 0,
      'Farah answers mail on real keys, under the table.',
    ],
    [
      d.front.button === 'letters' ? along(year, [2007, 0.36], [2011, 0.28], [2014, 0]) : 0,
      'Farah writes whole contracts on it, under the table.',
    ],
    [
      d.details.openBack ? along(year, [2007, 0.08], [2014, 0.05], [2018, 0]) : 0,
      'Farah changes the battery in the lift, and nobody notices.',
    ],
    unlock === 'pin'
      ? [
          along(year, [2014, 0], [2018, -0.12]),
          'A code alone is not a lock, says the IT department.',
        ]
      : [0.08, 'It locks itself and knows who may open it.'],
    [
      0.12 * share((dropsOf(f).level - f.usual.toughness) / 0.2),
      'It survives a car park, so it survives the sales team.',
    ],
    [
      d.details.simTray ? along(year, [2017, 0], [2018, 0.06], [2025, 0]) : 0,
      'Farah changes cards at every border.',
    ],
    [cooling.id === 'fan' ? -0.35 : 0, 'The fan can be heard in a meeting.'],
    [
      water === 'none' ? along(year, [2016, 0], [2020, -0.12]) : 0,
      'One spilt coffee, and a day of work is gone.',
    ],
  ];
};

const groups: Record<BuyerId, (f: Facts) => Likes> = {
  students,
  everyday,
  creators,
  power,
  business,
};

/** What each group likes or minds beyond the seven scores, in its own words. Strongest first. */
export const tastesOf = (f: Facts, cost: number) =>
  Object.fromEntries(
    (Object.keys(groups) as BuyerId[]).map((id) => [
      id,
      [...purse(f, cost, id), ...groups[id](f)]
        .filter(([effect]) => Math.abs(effect) >= FELT)
        .map(([effect, text]): Taste => ({ text, effect }))
        .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect)),
    ]),
  ) as Record<BuyerId, Taste[]>;
