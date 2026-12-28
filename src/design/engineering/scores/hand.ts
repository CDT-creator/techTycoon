import type { PhoneDesign } from '../../types';
import { along, type Curve } from '../maths';
import { BENDS, type Facts, type Look, PLASTIC_FRONTS } from '../measure';
import { choice, THIRSTY } from '../parts';
import type { Score } from '../types';
import { article, capital, grams, inline, mm, NBSP, say } from '../words';
import { type Points, tally } from './tally';

/** Drop resistance, 0 to 1, and the part that would go first. */
export function dropsOf(f: Facts): { level: number; weakest: string } {
  const bent = Math.max(f.d.display.curve, f.d.body.profile === 'waterfall' ? 1 : 0);
  // Armour stands proud of the glass and takes the knock first.
  const guard = f.frame.look === 'rubber' ? 0.25 : 0;
  const front = f.glass.toughness - bent * 0.18 + guard;
  const parts: [number, string][] = [
    [front, PLASTIC_FRONTS.includes(f.glass.id) ? 'front' : 'front glass'],
    [f.back.toughness, 'back'],
    [f.frame.toughness, 'frame'],
  ];
  return {
    level: front * 0.4 + f.back.toughness * 0.3 + f.frame.toughness * 0.3,
    weakest: parts.reduce((low, p) => (p[0] < low[0] ? p : low))[1],
  };
}

// prettier-ignore
const WATER: Record<PhoneDesign['inside']['water'], Curve> = {
  none: [[2007, 7], [2012, 6], [2016, 2], [2020, -3], [2026, -6]],
  splash: [[2010, 12], [2016, 8], [2020, 4], [2026, 1]],
  ip67: [[2013, 14], [2018, 12], [2026, 9]],
  ip68: [[2016, 15], [2026, 13]],
};

/** Backs that do not look the same after a year or two. */
const AGES: Record<string, string> = {
  ...Object.fromEntries(THIRSTY.map((id) => [id, 'takes up water and stains with use'])),
  softTouch: 'turns sticky after some years',
  leatherVegan: 'peels at the corners in time',
  leatherCactus: 'peels at the corners in time',
};

/** A front of plastic gives itself away at the first touch, whatever is around it. */
const FRONT_FEEL: Record<string, number> = {
  acrylic: -0.08,
  pressFilm: -0.08,
  shatterproof: -0.03,
};
/** Every opening in a waterproof phone is one more way in for the water. */
const LEAK = 2;

export function buildScore(f: Facts): Score {
  const { frame, back, usual, year, d, body, glass } = f;
  const feel = (frame.feel + back.feel) / 2 - usual.feel + (FRONT_FEEL[glass.id] ?? 0);
  const drops = dropsOf(f);
  const tough = drops.level - usual.toughness;
  const { water } = d.inside;
  const sealed = water === 'ip67' || water === 'ip68';
  const socket = d.details.headphone ? ', with one more opening to keep dry' : '';
  const shiny = ['gloss', 'polished'].includes(d.back.finish);
  const materials =
    frame.name === back.name
      ? `The ${inline(frame.name)} frame and back`
      : `${capital(article(inline(frame.name)))} frame and ${inline(back.name)} back`;
  return tally([
    [
      along(feel, [-0.5, 2], [-0.25, 12], [0, 25], [0.15, 33], [0.4, 38]),
      say(
        feel,
        [0.12, `${materials} feel expensive in the hand.`],
        [-0.08, `${materials} feel right for a phone of ${year}.`],
        [-0.25, `${materials} feel cheaper than most phones of ${year}.`],
        [-1, `${materials} feel cheap for ${year}.`],
      ),
    ],
    [
      along(tough, [-0.4, 0], [-0.15, 9], [0, 16], [0.2, 22], [0.35, 25], [0.5, 26]),
      say(
        tough,
        [0.15, 'It should shrug off most drops.'],
        [-0.03, 'It should survive an ordinary drop.'],
        [-0.18, `A fall onto a hard floor could crack the ${drops.weakest}.`],
        [-1, `The ${drops.weakest} will probably crack the first time it falls.`],
      ),
    ],
    [
      along(year, ...WATER[water]) - (sealed && d.details.headphone ? LEAK : 0),
      {
        none:
          year < 2016
            ? `It has no water protection, like most phones of ${year}.`
            : 'It has no protection from water at all.',
        splash: 'Rain and spills are fine, but not a swim.',
        ip67: `It survives half an hour in shallow water${socket}.`,
        ip68: `It is safe at the bottom of a pool${socket}.`,
      }[water],
    ],
    [
      along(glass.scratch, [0, -3], [0.5, 6], [0.8, 12], [1, 16]),
      say(
        glass.scratch,
        [0.7, 'Keys and coins hardly mark the front.'],
        [0.35, 'The front picks up fine scratches in time.'],
        [0, 'The front is scratched within days, and that is what people look at.'],
      ),
    ],
    [
      along(f.strength, [0.15, -14], [BENDS, -4], [0.5, 1], [0.8, 4]),
      say(
        f.strength,
        [0.5, 'It does not flex when you twist it.'],
        [BENDS, `At ${mm(body.thickness)} thick, it flexes a little when you twist it.`],
        [
          0,
          `At ${mm(body.thickness)} thick and ${mm(body.height)} tall, it could bend in a back pocket.`,
        ],
      ),
    ],
    d.details.openBack && [-2, 'The back creaks a little when it is squeezed.'],
    !!AGES[back.id] && [-6, `The ${inline(back.name)} back ${AGES[back.id]}.`],
    shiny
      ? [-2, 'The shiny back shows every fingerprint.']
      : [2, `The ${choice('finish', d.back.finish).name.toLowerCase()} back hides fingerprints.`],
  ]);
}

/** How each material sits in the hand. */
const GRIP: Record<Look, Points> = {
  leather: [8, 'is warm and easy to grip'],
  fabric: [8, 'is soft and never slips'],
  rubber: [8, 'never slips'],
  wood: [7, 'is warm to hold'],
  carbon: [6, 'has a fine texture to hold on to'],
  plastic: [5, 'is light and warm to hold'],
  metal: [4, 'is cool and a little slippery'],
  ceramic: [4, 'is smooth and slippery'],
  glass: [4, 'is smooth and slippery'],
};
/** Some are worked so that they do not sit like the rest of their kind. */
const WORKED: Record<string, Points> = {
  plasticRibbed: [7, 'has ridges that a finger can hold on to'],
  glassTextured: [6, 'has a pattern that a finger can hold on to'],
  slate: [5, 'is a little rough, so it stays put'],
  linenResin: [7, 'is warm and easy to grip'],
};
const EDGES: Record<PhoneDesign['body']['profile'], Points> = {
  round: [9, 'The rounded sides sit softly in the hand.'],
  bevel: [9, 'The tapered back settles into the palm.'],
  waterfall: [8, 'The waterfall edges are smooth, but easy to touch by mistake.'],
  flat: [7, 'The flat sides are easy to hold, though they press into the palm.'],
  chamfer: [5, 'The cut edges look neat and feel a little sharp.'],
};
/** A corner radius below this digs in, and a body wider than this needs two hands. In mm. */
export const SQUARE = 5;
export const TWO_HANDS = 78;

/** A bump that is not centred makes a phone rock when you tap it on a table. */
export const rocks = (f: Facts) =>
  f.body.bump >= 1.5 &&
  f.d.camera.place !== 'centre' &&
  f.d.camera.arrangement !== 'bar' &&
  f.d.camera.housing !== 'bar';

export function comfortScore(f: Facts): Score {
  const { body, usual, year, heat, back, d } = f;
  // Nobody buys armour to slip it into a shirt, so it is forgiven half of its bulk.
  const forgiven = f.frame.look === 'rubber' ? 0.5 : 1;
  const slim = 1 + (body.thickness / usual.thickness - 1) * forgiven;
  const heft = 1 + (f.weight / usual.weight - 1) * forgiven;
  const [edge, edgeText] = EDGES[d.body.profile];
  const [grip, gripText] = WORKED[back.id] ?? GRIP[back.look];
  const slippery = ['gloss', 'polished'].includes(d.back.finish) ? 1 : 0;
  const wide = mm(body.width);
  const square = body.radius < SQUARE;
  return tally([
    [
      along(
        body.width - along(year, [2007, -6], [2013, -2], [2019, 2]),
        [46, 16],
        [58, 21],
        [66, 22],
        [70, 21],
        [75, 15],
        [80, 7],
        [88, -2],
      ) - along(body.height, [150, 0], [165, 3], [185, 9]),
      body.height > 168
        ? `At ${mm(body.height)} tall, the top corner is out of reach.`
        : say(
            -body.width,
            [-62, `At ${wide} wide, a thumb reaches the whole screen.`],
            [-72.5, `At ${wide} wide, it suits most hands.`],
            [-TWO_HANDS, `At ${wide} wide, it is a stretch for small hands.`],
            [-100, `At ${wide} wide, it needs two hands.`],
          ),
    ],
    [
      along(slim, [0.6, 22], [0.8, 19], [1, 13], [1.25, 5], [1.7, -2]),
      say(
        -slim,
        [-0.8, `At ${mm(body.thickness)}, it is one of the thinnest phones of ${year}.`],
        [-1.12, `It is ${mm(body.thickness)} thick and slips into a pocket.`],
        [-1.3, `It is ${mm(body.thickness)} thick, a little more than most.`],
        [-9, `It is ${mm(body.thickness)} thick and bulges in a pocket.`],
      ),
    ],
    [
      along(heft, [0.6, 20], [0.85, 17], [1, 12], [1.2, 5], [1.5, -6]),
      say(
        -heft,
        [-0.9, `It weighs ${grams(f.weight)}, light for ${year}.`],
        [-1.12, `It weighs ${grams(f.weight)}, about what you would expect.`],
        [-1.25, `It weighs ${grams(f.weight)}, and long calls get tiring.`],
        [-9, `At ${grams(f.weight)}, it drags a jacket pocket down.`],
      ),
    ],
    square
      ? [edge - 5, 'The square corners dig into the palm.']
      : d.body.backCurve > 0.35 && d.body.profile !== 'round'
        ? [Math.min(14, edge + d.body.backCurve * 6), 'The curved back fills the palm.']
        : [Math.min(14, edge + d.body.backCurve * 4), edgeText],
    [grip - slippery, `The ${inline(back.name)} back ${gripText}.`],
    rocks(f) && [
      -along(body.bump, [1.5, 1], [3, 3], [5, 6]),
      'The camera bump makes it rock on a table.',
    ],
    heat.skin > 41.5 && [
      -along(heat.skin, [41.5, 1], [44, 3], [47, 8]),
      `The back reaches ${Math.round(heat.skin)}${NBSP}°C in long games.`,
    ],
  ]);
}
