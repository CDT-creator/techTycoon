import { catalog, pick } from '../../catalog';
import { mostSupport } from '../../selwick';
import type { PhoneDesign } from '../../types';
import { template } from '../build';
import { type Klass, klasses } from '../usual';
import { type Change, type Idea, NAMES } from './ideas';

/** Unlocking, water, sound and keys. */
export function features(d: PhoneDesign): Idea[] {
  const { year } = d;
  type Inside = Pick<
    PhoneDesign['inside'],
    'unlock' | 'speakers' | 'haptics' | 'water' | 'nfc' | 'infrared' | 'fmRadio'
  >;
  type Details = Pick<PhoneDesign['details'], 'headphone' | 'sideKey' | 'stylus' | 'grille'>;
  const equipped =
    (inside: Inside, details: Details): Change =>
    (p) => ({
      ...p,
      inside: { ...p.inside, ...inside, unlock: opensWith(p, inside.unlock) },
      details: { ...p.details, ...details },
    });
  const of = (klass: Klass): [Inside, Details] => {
    const { unlock, speakers, haptics, water, nfc } = template(year, klass).inside;
    const { headphone, sideKey, grille } = template(year, klass).details;
    return [
      { unlock, speakers, haptics, water, nfc, infrared: false, fmRadio: false },
      { headphone, sideKey, grille, stylus: false },
    ];
  };
  const [inside, details] = of('middle');
  const latest = <T extends string>(list: readonly (readonly [number, T])[]) =>
    list.findLast(([from]) => from <= year)![1];
  const blurbs: Record<Klass, string> = {
    entry: 'Only what a phone cannot do without. Cheap to make, easy to repair, quickly forgotten.',
    middle: `The extras people expect in ${year}, and none they would have to look up.`,
    top: 'Every comfort of the year, well made. Each one takes room, money and a seal.',
  };
  const sealed = latest([
    [2007, 'none'],
    [2010, 'splash'],
    [2013, 'ip67'],
    [2016, 'ip68'],
  ] as const);
  const loud = latest([
    [2007, 'mono'],
    [2012, 'stereo'],
    [2019, 'quad'],
  ] as const);
  return [
    ...klasses.map((klass) => ({
      id: klass,
      name: NAMES[klass],
      blurb: blurbs[klass],
      change: equipped(...of(klass)),
    })),
    year < 2010
      ? {
          id: 'bare',
          name: 'Bare essentials',
          blurb:
            'It rings and that is all: no buzz, no socket, no keys. Light, cheap and easy to miss.',
          change: equipped(
            { ...inside, haptics: 'none' },
            { headphone: false, sideKey: 'none', stylus: false, grille: 'slots' },
          ),
        }
      : {
          id: 'weather',
          name: 'All weather',
          blurb:
            'Sealed against water, with a switch you can feel through gloves. One speaker, and no socket to leak.',
          change: equipped(
            { ...inside, water: sealed, speakers: 'mono' },
            { ...details, headphone: false, sideKey: 'mute', grille: 'mesh' },
          ),
        },
    ...(loud === 'mono'
      ? [
          {
            id: 'jukebox',
            name: 'Pocket jukebox',
            blurb:
              'A loud speaker, a headphone socket and a radio that costs nothing to listen to. Music first, and no quiet corner anywhere.',
            change: equipped(
              { ...inside, speakers: 'loud', fmRadio: true },
              { ...details, headphone: true, grille: 'mesh' },
            ),
          },
        ]
      : [
          {
            id: 'concert',
            name: 'Concert hall',
            blurb:
              'The fullest sound of the year and a headphone socket. Every opening lets water in sooner.',
            change: equipped(
              { ...inside, speakers: loud, water: year < 2014 ? 'none' : 'splash' },
              { ...details, headphone: true, grille: 'mesh' },
            ),
          },
        ]),
  ];
}

/** The way of unlocking that this phone can have and that comes closest to the one asked for. */
function opensWith(d: PhoneDesign, wanted: PhoneDesign['inside']['unlock']) {
  const possible: Partial<Record<PhoneDesign['inside']['unlock'], boolean>> = {
    home: d.front.button === 'round' || d.front.button === 'pill',
    underScreen: pick(catalog.panels, d.display.panel).kind === 'oled',
    face: ['notch', 'smallNotch', 'pill'].includes(d.display.cutout) || d.display.bezelTop >= 6,
  };
  if (possible[wanted] !== false) return wanted;
  return d.year >= 2015 ? 'side' : d.year >= 2014 ? 'rear' : 'pin';
}

/** Every promise worth a card, with what it asks of the engineers. */
const PROMISES: Record<number, [name: string, blurb: string]> = {
  1: ['One year', 'Nothing extra to pay. After twelve months the owners are on their own.'],
  2: ['Two years', 'A little money and a second round of updates. Careful buyers will want more.'],
  3: [
    'Three years',
    'Buyers feel looked after. Your engineers will be busy with old phones for longer.',
  ],
  4: [
    'Four years',
    'Companies sign for hundreds of phones. Your engineers sign for four years of work.',
  ],
  5: [
    'Five years',
    'A phone that outlives its battery. So does the work of keeping it up to date.',
  ],
  7: [
    'Seven years',
    'Nobody will ask twice. Somebody will be fitting updates to it when they are a parent.',
  ],
};

/**
 * The promise on the box, up to the longest that anyone would believe in the year. Five cards
 * at most, so once seven years are possible nobody is offered a single one.
 */
export function software({ year }: PhoneDesign): Idea[] {
  const most = mostSupport(year);
  return Object.entries(PROMISES)
    .map(([years, [name, blurb]]) => ({ support: Number(years), name, blurb }))
    .filter(({ support }) => support <= most && !(most === 7 && support === 1))
    .map(({ support, name, blurb }) => ({
      id: `support${support}`,
      name,
      blurb,
      change: (d) => ({ ...d, software: { support } }),
    }));
}
