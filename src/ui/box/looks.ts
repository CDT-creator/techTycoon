import { catalog, choices, pick } from '../../design/catalog';
import { type Arriving, isOut, type Shelves } from '../../design/days';
import type { BoxDesign, Company, Hex, PhoneDesign } from '../../design/types';
import { luminance, mix, readable } from '../../three/box/colour';

/** Everything about a box except the words on it and what goes in it, which stay the player's. */
export type Dress = Omit<BoxDesign, 'message' | 'sideText' | 'contents'>;

export interface Look {
  id: string;
  name: string;
  blurb: string;
  /** Its paper, its shape and its tray, which all have to be on sale. */
  parts: Arriving[];
  /** The backdrop it is photographed on. Not part of the box. */
  set: Hex;
  dress: Dress;
}

type Maker = (d: PhoneDesign, company: Company | null) => Dress;
const INK: Hex = '#17181a';
const PAPER: Hex = '#f4f2ee';

const plain: Dress = {
  style: 'lid',
  stock: 'coated',
  colour: PAPER,
  accent: INK,
  inside: PAPER,
  art: 'device',
  pattern: 'none',
  print: 'flat',
  room: 0.3,
  tray: 'card',
  trayColour: PAPER,
  ribbon: false,
  seal: 'sticker',
};
const fixed =
  (over: Partial<Dress>): Maker =>
  () => ({ ...plain, ...over });

// prettier-ignore
const makers: [id: string, name: string, set: Hex, blurb: string, make: Maker][] = [
  ['gallery', 'Gallery', '#c5ccd3', 'White walls, one picture, a flash of colour inside.',
    (d) => ({ ...plain, stock: 'softTouch', inside: d.back.colour, ribbon: true })],
  ['twin', 'Twin', '#eeebe4', 'Dressed in the colours of the phone it carries.',
    (d) => ({
      ...plain, stock: 'softTouch', colour: d.back.colour, accent: readable(d.frame.colour, d.back.colour, 2.6),
      inside: d.frame.colour, art: 'pair', print: 'spotGloss', trayColour: d.back.colour, ribbon: true,
    })],
  ['blackout', 'Blackout', '#ffc229', 'Gloss black on matte black. Tilt it to read it.',
    fixed({
      style: 'magnetic', stock: 'softTouch', colour: INK, accent: '#3a3b40', inside: '#26262a', art: 'wordmark',
      print: 'spotGloss', room: 0.4, tray: 'foam', trayColour: INK, ribbon: true, seal: 'none',
    })],
  ['parcel', 'Parcel', '#7cc4f2', 'Brown card, black ink and a paper band. Nothing to hide.',
    fixed({
      style: 'sleeve', stock: 'kraft', inside: '#d9442f', art: 'wordmark', room: 0.2, tray: 'pulp', seal: 'band',
    })],
  ['jewel', 'Jewel case', '#f0bfa9', 'Bottle green, gold foil and velvet. It expects to be kept.',
    fixed({
      style: 'magnetic', stock: 'linen', colour: '#12452f', accent: '#d6ae5e', inside: '#e4d2b3', art: 'logo',
      print: 'foil', room: 0.5, tray: 'velvet', trayColour: '#12452f', ribbon: true, seal: 'none',
    })],
  ['record', 'Record shop', '#97dcbd', 'Cut-paper shapes in two loud colours.',
    fixed({
      style: 'sleeve', stock: 'uncoated', colour: '#ffc229', accent: '#d9442f', inside: '#1d4dd1', art: 'pattern',
      pattern: 'blocks', room: 0.2, trayColour: '#1d4dd1', seal: 'none',
    })],
  ['house', 'House colours', '#eeebe4', 'Your colour, your mark in silver foil, and rays behind it.',
    (_, company) => {
      const colour = company?.colour ?? '#1d4dd1';
      return {
        ...plain, style: 'drawer', colour, accent: readable('#e4e5e8', colour, 1.7), inside: mix(colour, INK, 0.45),
        art: 'logo', pattern: 'rays', print: 'foil', trayColour: mix(colour, INK, 0.45), ribbon: true, seal: 'none',
      };
    }],
  ['map', 'Map case', '#ff7a2f', 'A tube wrapped in contour lines. It will not stack, and nobody will mind.',
    fixed({
      style: 'tube', stock: 'uncoated', colour: '#e6e3dc', accent: '#0b7a4d', inside: '#0b7a4d', art: 'wordmark',
      pattern: 'contour', trayColour: '#e6e3dc', ribbon: true, seal: 'none',
    })],
  ['tin', 'Biscuit tin', '#f78fb0', 'Bare metal board, pressed so your thumb finds the logo.',
    fixed({
      stock: 'metallic', colour: '#ffffff', accent: '#50565e', inside: '#ae1c50', art: 'logo', pattern: 'lines',
      print: 'emboss', room: 0.4, tray: 'velvet', trayColour: '#ae1c50', ribbon: true,
    })],
  ['halftone', 'Halftone', '#1fb3b0', 'Newsprint dots in hot pink. Hard to lose in a shop.',
    fixed({
      style: 'drawer', stock: 'gloss', colour: '#ff8cbb', accent: '#ae1c50', inside: '#ffc229', art: 'pattern',
      pattern: 'dots', room: 0.2, trayColour: '#ffc229', ribbon: true, seal: 'none',
    })],
  ['meadow', 'Meadow', '#a9bd8e', 'Seed paper and moulded pulp. Plant the lid when you are done.',
    fixed({
      stock: 'seed', colour: '#ffffff', accent: '#12452f', inside: '#cddb9c', art: 'logo', room: 0.15, tray: 'pulp',
      trayColour: '#ffffff', seal: 'band',
    })],
  ['letter', 'Love letter', '#e5432d', 'A cotton envelope tied with string. Slim, and a little shy.',
    fixed({
      style: 'slim', stock: 'cotton', colour: '#f9d9e1', accent: '#ae1c50', inside: '#ae1c50', art: 'logo',
      print: 'emboss', room: 0.1, trayColour: '#f9d9e1', seal: 'none',
    })],
];

/** Ready-made boxes to start from, drawn for this phone and this company. */
export function looksFor(d: PhoneDesign, company: Company | null): Look[] {
  return makers.map(([id, name, set, blurb, make]) => {
    const dress = make(d, company);
    const parts = [
      pick(catalog.stocks, dress.stock),
      pick(choices.boxStyle, dress.style),
      pick(choices.tray, dress.tray),
    ];
    return { id, name, set, blurb, parts, dress };
  });
}

/** Puts a look on, keeping the words and the contents. */
export const wear = (box: BoxDesign, dress: Dress): BoxDesign => ({ ...box, ...dress });

/** The look a box is wearing, if it has not been changed since. */
export function lookOf(box: BoxDesign, looks: Look[]): string | undefined {
  return looks.find(({ dress }) =>
    Object.entries(dress).every(([key, value]) => box[key as keyof Dress] === value),
  )?.id;
}

/** Paper, ink and lining that go together: [box, print, inside]. */
// prettier-ignore
const PALETTES: [Hex, Hex, Hex][] = [
  ['#f4f2ee', '#17181a', '#ff5a2c'], ['#17181a', '#f7e04a', '#f7e04a'], ['#182c52', '#e4d2b3', '#d9442f'],
  ['#0d6c71', '#eee2cd', '#e5432d'], ['#ffc229', '#17181a', '#1d4dd1'], ['#f9d9e1', '#ae1c50', '#ffb47d'],
  ['#2d1932', '#88d3c5', '#6b4fd4'], ['#cddb9c', '#12452f', '#ea9db3'], ['#d9442f', '#f4f2ee', '#0f172b'],
  ['#d2e7f0', '#1d4dd1', '#ffc229'], ['#12452f', '#d6ae5e', '#f4c8bf'], ['#33231d', '#dfa791', '#0f6a49'],
];

/** A box nobody asked for that still holds together. `next` gives numbers from 0 to 1. */
export function surprise(shelves: Shelves, next: () => number): Dress {
  const any = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)]!;
  const made = <T extends Arriving & { id: string }>(list: readonly T[]) =>
    any(list.filter((o) => isOut(o, shelves))).id;
  const [colour, accent, inside] = any(PALETTES);
  const art = any(['device', 'logo', 'wordmark', 'pattern', 'pair'] as const);
  const patterns = choices.boxPattern.slice(art === 'pattern' ? 1 : 0);
  // Pale ink disappears on brown or grey card, and printed papers hide it.
  const suits = catalog.stocks.filter((s) => !s.recycled || luminance(accent) < 0.2);
  return {
    style: made(choices.boxStyle) as Dress['style'],
    stock: made(suits),
    colour,
    accent,
    inside,
    art,
    pattern:
      art === 'device' || next() < 0.35
        ? (patterns[0]!.id as Dress['pattern'])
        : (made(patterns) as Dress['pattern']),
    print: made(choices.boxPrint) as Dress['print'],
    room: Math.round(next() * 10) / 20,
    tray: made(choices.tray) as Dress['tray'],
    trayColour: next() < 0.5 ? inside : colour,
    ribbon: next() < 0.6,
    seal: made(choices.seal) as Dress['seal'],
  };
}
