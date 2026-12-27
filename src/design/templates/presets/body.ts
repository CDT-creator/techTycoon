import { catalog, pick } from '../../catalog';
import type { Material } from '../../catalog/types';
import { limits } from '../../engineering';
import type { Hex, PhoneDesign } from '../../types';
import { template } from '../build';
import { type Klass, klasses } from '../usual';
import { type Change, type Idea, most, NAMES, newest, on, small } from './ideas';

/** Shape. The insides stay as they are, so a smaller body has to be thicker. */
export function drawing(d: PhoneDesign): Idea[] {
  const { year } = d;
  const blurbs: Record<Klass, string> = {
    entry: 'Small and rounded, easy to hold and cheap to make. The screen is small too.',
    middle: `The usual size of ${year}. It suits most hands and stands out in none.`,
    top: 'A large, slim body with a large picture. Heavier, and harder to use with one hand.',
  };
  const middle = template(year, 'middle').body;
  const shape =
    (over: Partial<PhoneDesign['body']>): Change =>
    (p) => ({ ...p, body: { ...p.body, ...over } });
  const scaled = (width: number, height: number): Partial<PhoneDesign['body']> => ({
    width: on(middle.width * width, limits.width),
    height: on(middle.height * height, limits.height),
    thickness: middle.thickness,
  });
  return [
    ...klasses.map((klass) => ({
      id: klass,
      name: NAMES[klass],
      blurb: blurbs[klass],
      change: shape(template(year, klass).body),
    })),
    {
      id: 'pocketable',
      name: 'Pocketable',
      blurb: 'Short and narrow, so one thumb reaches everything. The same parts make it thicker.',
      change: shape({ ...scaled(0.88, 0.86), radius: 12, profile: 'round', backCurve: 0.25 }),
    },
    {
      id: 'wide',
      name: 'Two hands',
      blurb:
        'A picture as large as a notebook, and room for a big battery. No pocket will like it.',
      change: shape({ ...scaled(1.14, 1.08), radius: 10, profile: 'flat', backCurve: 0 }),
    },
  ];
}

/** Materials that have a colour of their own. The others are painted, dyed or anodised. */
const RAW = /wood|leather|carbon/;
const RAW_METALS = ['steel', 'titanium', 'titaniumClad', 'brass', 'copper', 'goldPlated', 'slate'];
const channels = (hex: Hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const distance = (a: Hex, b: Hex) => Math.hypot(...channels(a).map((n, i) => n - channels(b)[i]!));
/** The colour a material can really have that comes closest to the one it had. */
const suited = (m: Material, colour: Hex): Hex =>
  RAW.test(m.look) || RAW_METALS.includes(m.id)
    ? most(m.colours, (c) => -distance(c, colour))
    : colour;

function dressed(frameId: string, backId: string): Change {
  return (d) => {
    const frame = pick(catalog.frames, frameId);
    const wanted = pick(catalog.backs, backId);
    // Metal would stop the wireless charging this phone already has.
    const blocks = d.inside.wireless > 0 && wanted.radio < 0.5;
    const back = blocks ? pick(catalog.backs, 'glass') : wanted;
    const finish = (m: Material, now: PhoneDesign['frame']['finish']) =>
      m.finishes.includes(now) ? now : m.finishes[0]!;
    const rim = suited(frame, d.frame.colour);
    const shell = suited(back, d.back.colour);
    return {
      ...d,
      frame: { material: frame.id, finish: finish(frame, d.frame.finish), colour: rim },
      back: {
        ...d.back,
        material: back.id,
        finish: finish(back, d.back.finish),
        colour: shell,
      },
      // A housing that matched the back goes on matching it.
      camera: d.camera.colour === d.back.colour ? { ...d.camera, colour: shell } : d.camera,
      details: { ...d.details, antennaLines: frame.radio < 0.5, keyColour: rim },
    };
  };
}

export function materials(d: PhoneDesign): Idea[] {
  const { year } = d;
  const idea = (id: string, name: string, frameId: string, backId: string, say?: string): Idea => {
    const change = dressed(frameId, backId);
    const next = change(d);
    const frame = pick(catalog.frames, next.frame.material);
    const back = pick(catalog.backs, next.back.material);
    const what =
      frame.name === back.name
        ? `${frame.name} all round.`
        : `${frame.name} with ${small(back.name)}.`;
    return { id, name, blurb: say ?? `${what} ${back.blurb}`, change };
  };
  const classes = klasses.map((klass) => {
    const { frame, back } = template(year, klass);
    return idea(klass, NAMES[klass], frame.material, back.material);
  });
  const warm = newest(
    ['softTouch', 'leather', 'bamboo', 'walnut', 'leatherVegan', 'leatherCactus'].map((id) =>
      pick(catalog.backs, id),
    ),
    year,
  )!;
  return [
    ...classes,
    idea('warm', 'Warm to hold', year < 2015 ? 'polycarbonate' : 'aluminium', warm.id),
    idea(
      'tough',
      'Takes a beating',
      year < 2008 ? 'reinforcedNylon' : 'rubberised',
      year < 2010 ? 'softTouch' : year < 2017 ? 'aramid' : 'linenResin',
      'Bounces off a hard floor and comes up smiling. Thicker, and nobody will call it elegant.',
    ),
  ];
}

/** Colour, pattern, logo and the picture on the screen. Free play, nearly free of charge. */
export function brand(d: PhoneDesign): Idea[] {
  const { year } = d;
  const painted =
    (
      from: PhoneDesign,
      back: Partial<PhoneDesign['back']>,
      logo: Partial<PhoneDesign['brand']>,
    ): Change =>
    (p) => {
      const frame = suited(pick(catalog.frames, p.frame.material), from.frame.colour);
      const shell = pick(catalog.backs, p.back.material);
      const { place, finish, colour, size } = from.brand;
      return {
        ...p,
        backdrop: from.backdrop,
        frame: { ...p.frame, colour: frame },
        back: {
          ...p.back,
          pattern: 'solid',
          ...back,
          colour: suited(shell, back.colour ?? from.back.colour),
          colour2: back.colour2 ?? from.back.colour2,
        },
        display: {
          ...p.display,
          wallpaper: from.display.wallpaper,
          wallpaperColour: from.display.wallpaperColour,
        },
        camera: {
          ...p.camera,
          colour: suited(shell, back.colour ?? from.back.colour),
          ring: frame,
        },
        details: { ...p.details, keyColour: frame },
        brand: { ...p.brand, place, finish, colour, size, ...logo },
      };
    };
  const [bright, pale, deep] = klasses.map((klass) => template(year, klass)) as [
    PhoneDesign,
    PhoneDesign,
    PhoneDesign,
  ];
  return [
    {
      id: 'bright',
      name: 'Bright',
      blurb: 'A strong, happy colour that shows across a shop. Offices will ask for a quieter one.',
      change: painted(bright, {}, {}),
    },
    {
      id: 'pale',
      name: 'Pale and calm',
      blurb: 'A light colour with a thin dark logo. It suits everybody and surprises nobody.',
      change: painted(pale, {}, {}),
    },
    {
      id: 'deep',
      name: 'Deep and polished',
      blurb: 'A dark, rich colour with a mirror logo. It looks dear, and shows every fingerprint.',
      change: painted(deep, {}, {}),
    },
    {
      id: 'split',
      name: 'Two-tone',
      blurb:
        'Two colours that meet across the back. Easy to remember, and a second coat to pay for.',
      change: painted(
        bright,
        { pattern: 'twotone', patternStrength: 0.8, colour2: pale.back.colour },
        {},
      ),
    },
    {
      id: 'quiet',
      name: 'Hardly a word',
      blurb:
        'One colour all over and a small engraved mark. Lovely in the hand, silent in a window.',
      change: painted(
        deep,
        {},
        {
          place: 'lower',
          finish: 'engraved',
          size: 0.7,
          colour: deep.back.colour,
        },
      ),
    },
  ];
}
