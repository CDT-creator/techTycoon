import { catalog, choices, pick } from '../../../design/catalog';
import type { Material } from '../../../design/catalog/types';
import { isOut, type Shelves } from '../../../design/days';
import type {
  BackPattern,
  Finish,
  FrameProfile,
  Hex,
  LogoFinish,
  PhoneDesign,
  Wallpaper,
} from '../../../design/types';
import { hexToHsv } from '../../kit/colour';
import { distance, partners } from '../paint';
import type { Dice } from './dice';
import { fresh } from './parts';
import type { Taste } from './taste';

/** What it looks like: one strong idea for the back, and everything else in tune with it. */

const plain = (hex: Hex) => {
  const { s, v } = hexToHsv(hex);
  return s < 0.22 || v < 0.22;
};
/** Degrees between two hues, 0 to 180. */
const turn = (a: Hex, b: Hex) => {
  const d = Math.abs(hexToHsv(a).h - hexToHsv(b).h) % 360;
  return Math.min(d, 360 - d);
};
/** Colours that can touch: one of them quiet, or both from the same family. */
export const agree = (a: Hex, b: Hex) => plain(a) || plain(b) || turn(a, b) < 32;

const metal = (hex: Hex) => ['#d6ae5e', '#e4d2b3', '#dfa791', '#d6d8db', '#50565e'].includes(hex);

function chooseFrame(back: Hex, shelves: Shelves, dice: Dice) {
  const sober = catalog.frames.filter((f) => f.look !== 'rubber' || dice.often(0.15));
  const material = dice.one(fresh(sober, shelves, 12));
  const suits = material.colours.filter((c) => agree(c, back));
  const closest = [...material.colours].sort((a, b) => distance(a, back) - distance(b, back))[0]!;
  // Usually a match for the back, now and then a metal that sets it off.
  const colour = suits.length && dice.often(0.65) ? dice.one(suits) : closest;
  return { material: material.id, finish: dice.one(material.finishes), colour };
}

/** Behind the phone it is always dark in the lab, so something about it has to catch the light. */
const SHOWS = 0.42;
export const seenInTheDark = ({ back, frame }: PhoneDesign) =>
  Math.max(hexToHsv(back.colour).v, hexToHsv(frame.colour).v) >= SHOWS;

const BUSY: BackPattern[] = ['circuit', 'terrazzo', 'grid', 'facets'];

function choosePattern(
  material: Material,
  colour: Hex,
  shelves: Shelves,
  dice: Dice,
  often: number,
) {
  const natural = ['wood', 'carbon', 'metal'].includes(material.look);
  const open = choices.pattern
    .filter((p) => isOut(p, shelves) && p.id !== 'solid')
    .map((p) => p.id as BackPattern);
  const pattern = dice.often(natural ? often * 0.2 : often) ? dice.one(open) : 'solid';
  const calm = BUSY.includes(pattern) ? [0.2, 0.45] : [0.3, 0.75];
  return {
    pattern,
    colour2: dice.one(partners(colour).filter((c) => agree(c, colour) || metal(c))) ?? '#f4f2ee',
    patternStrength: Math.round(dice.between(calm[0]!, calm[1]!) * 20) / 20,
  };
}

/** Paper that the phone stands out from, in a colour that gets on with it. */
function chooseBackdrop(back: Hex, frame: Hex, dice: Dice): Hex {
  const clear = catalog.backdrops.map((b) => b.hex).filter((hex) => distance(hex, back) > 105);
  const tuned = clear.filter(
    (hex) =>
      (plain(back) || agree(hex, back) || turn(hex, back) > 140) && distance(hex, frame) > 60,
  );
  return dice.one(tuned.length ? tuned : clear);
}

const PROFILES: [FrameProfile, number][] = [
  ['round', 3],
  ['flat', 4],
  ['chamfer', 2],
  ['bevel', 2],
  ['waterfall', 0.6],
];
/** Corners that look right with each edge. */
const RADIUS: Record<FrameProfile, [number, number]> = {
  round: [10, 17],
  flat: [8, 15],
  chamfer: [6, 12],
  bevel: [8, 14],
  waterfall: [10, 15],
};

export function freshBody(d: PhoneDesign, shelves: Shelves, dice: Dice): PhoneDesign['body'] {
  const known = (id: FrameProfile) => isOut(pick(choices.profile, id), shelves);
  const profile = dice.weighted(PROFILES.filter(([id]) => known(id)));
  const [least, most] = RADIUS[profile];
  const half = (n: number) => Math.round(n * 2) / 2;
  return {
    ...d.body,
    profile,
    width: half(d.body.width + dice.between(-2.5, 2.5)),
    height: half(d.body.height + dice.between(-4, 4)),
    radius: half(dice.between(least, most)),
    backCurve: dice.often(0.55) ? 0 : Math.round(dice.between(0.15, 0.7) * 20) / 20,
  };
}

/** Dresses the phone from its back outwards. */
export function freshLook(d: PhoneDesign, shelves: Shelves, dice: Dice, taste: Taste): PhoneDesign {
  const material = dice.one(fresh(catalog.backs, shelves, 14));
  const mood = dice.often(taste.lively);
  const inMood = material.colours.filter((c) => plain(c) !== mood);
  const colour = dice.one(inMood.length ? inMood : material.colours);
  const frame = chooseFrame(colour, shelves, dice);
  const backdrop = chooseBackdrop(colour, frame.colour, dice);
  const back = {
    material: material.id,
    finish: dice.one(material.finishes) as Finish,
    colour,
    ...choosePattern(material, colour, shelves, dice, taste.pattern),
  };
  const lively = [colour, backdrop, back.colour2].find((c) => !plain(c)) ?? '#6893ea';
  const inks = choices.logoFinish.filter((f) => isOut(f, shelves) && f.id !== 'glow');
  const loud = partners(colour);
  return {
    ...d,
    backdrop,
    back,
    frame,
    display: {
      ...d.display,
      wallpaper: dice.one(choices.wallpaper.filter((w) => isOut(w, shelves))).id as Wallpaper,
      wallpaperColour: lively,
    },
    camera: {
      ...d.camera,
      colour: dice.often(0.7) ? colour : dice.one(['#17181a', '#2b2c30'] as const),
      ring: frame.colour,
    },
    details: {
      ...d.details,
      // A key in a surprising colour is the cheapest joke in the business.
      keyColour: dice.often(0.2) ? dice.one(loud) : frame.colour,
    },
    brand: {
      ...d.brand,
      place: dice.weighted([
        ['centre', 3],
        ['lower', 3],
        ['upper', 1],
        ['side', 1.5],
      ]),
      finish: dice.one(inks).id as LogoFinish,
      colour: metal(frame.colour)
        ? frame.colour
        : dice.one(['#f4f2ee', '#d6d8db', '#d6ae5e'] as const),
      size: Math.round(dice.between(0.75, 1.25) * 20) / 20,
      wordmark: dice.often(0.25),
    },
  };
}
