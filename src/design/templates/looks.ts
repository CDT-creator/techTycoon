import { catalog } from '../catalog';
import type { Hex, Wallpaper } from '../types';
import type { Klass } from './usual';

type Row = [back: string, frame: string, glow: string, room: string];

/**
 * One look for each class and year: back, frame, the colour of the picture on the screen and
 * the room behind the phone. Entry phones are bright plastic, the middle is pale and quiet,
 * and top phones wear deep colours with bright metal round them.
 */
// prettier-ignore
const looks: Record<Klass, Record<number, Row>> = {
  entry: {
    2007: ['Poppy', 'Poppy', 'Sunflower', 'Kiln'],
    2008: ['Sunflower', 'Sunflower', 'Tangerine', 'Tobacco'],
    2009: ['Azure', 'Azure', 'Seafoam', 'Deep navy'],
    2010: ['Signal red', 'Signal red', 'Coral', 'Blackcurrant'],
    2011: ['Lime', 'Lime', 'Lemon', 'Billiard room'],
    2012: ['Tangerine', 'Tangerine', 'Sunflower', 'Kiln'],
    2013: ['Lagoon', 'Lagoon', 'Mint', 'Harbour'],
    2014: ['Bubblegum', 'Bubblegum', 'Peach', 'Midnight plum'],
    2015: ['Cornflower', 'Cornflower', 'Ice', 'Slate roof'],
    2016: ['Jade', 'Jade', 'Lemon', 'Billiard room'],
    2017: ['Coral', 'Coral', 'Apricot', 'Blackcurrant'],
    2018: ['Cobalt', 'Cobalt', 'Sky', 'Deep navy'],
    2019: ['Wisteria', 'Wisteria', 'Rose', 'Midnight plum'],
    2020: ['Seafoam', 'Seafoam', 'Lagoon', 'Harbour'],
    2021: ['Apricot', 'Apricot', 'Coral', 'Tobacco'],
    2022: ['Sky', 'Sky', 'Cornflower', 'Slate roof'],
    2023: ['Rose', 'Rose', 'Raspberry', 'Blackcurrant'],
    2024: ['Pistachio', 'Pistachio', 'Fern', 'Billiard room'],
    2025: ['Blush', 'Blush', 'Coral', 'Kiln'],
    2026: ['Lavender', 'Lavender', 'Iris', 'Midnight plum'],
  },
  middle: {
    2007: ['Paper white', 'Paper white', 'Marmalade', 'Harbour'],
    2008: ['Fog', 'Fog', 'Azure', 'Slate roof'],
    2009: ['Linen', 'Linen', 'Terracotta', 'Billiard room'],
    2010: ['Paper white', 'Paper white', 'Lagoon', 'Kiln'],
    2011: ['Ice', 'Ice', 'Cobalt', 'Deep navy'],
    2012: ['Chalk', 'Chalk', 'Poppy', 'Tobacco'],
    2013: ['Silver', 'Silver', 'Jade', 'Harbour'],
    2014: ['Champagne', 'Champagne', 'Coral', 'Midnight plum'],
    2015: ['Silver', 'Silver', 'Azure', 'Kiln'],
    2016: ['Rose gold', 'Rose gold', 'Raspberry', 'Blackcurrant'],
    2017: ['Paper white', 'Silver', 'Iris', 'Slate roof'],
    2018: ['Ice', 'Silver', 'Cornflower', 'Deep navy'],
    2019: ['Mint', 'Silver', 'Lagoon', 'Billiard room'],
    2020: ['Fog', 'Silver', 'Tangerine', 'Harbour'],
    2021: ['Lavender', 'Silver', 'Grape', 'Midnight plum'],
    2022: ['Sage', 'Champagne', 'Marmalade', 'Billiard room'],
    2023: ['Sky', 'Silver', 'Cobalt', 'Deep navy'],
    2024: ['Linen', 'Champagne', 'Rust', 'Tobacco'],
    2025: ['Blush', 'Champagne', 'Raspberry', 'Blackcurrant'],
    2026: ['Paper white', 'Silver', 'Ember', 'Slate roof'],
  },
  top: {
    2007: ['Gunmetal', 'Silver', 'Azure', 'Slate roof'],
    2008: ['Saddle', 'Silver', 'Marmalade', 'Kiln'],
    2009: ['Oxblood', 'Gold', 'Ember', 'Tobacco'],
    2010: ['Midnight', 'Silver', 'Cobalt', 'Harbour'],
    2011: ['Cherry', 'Silver', 'Raspberry', 'Blackcurrant'],
    2012: ['Graphite', 'Champagne', 'Lagoon', 'Harbour'],
    2013: ['Midnight', 'Champagne', 'Sunflower', 'Slate roof'],
    2014: ['Champagne', 'Champagne', 'Raspberry', 'Midnight plum'],
    2015: ['Rust', 'Rose gold', 'Coral', 'Kiln'],
    2016: ['Navy', 'Gold', 'Azure', 'Deep navy'],
    2017: ['Oxblood', 'Silver', 'Poppy', 'Blackcurrant'],
    2018: ['Bottle green', 'Gold', 'Jade', 'Tobacco'],
    2019: ['Petrol', 'Silver', 'Seafoam', 'Midnight plum'],
    2020: ['Navy', 'Gold', 'Marmalade', 'Kiln'],
    2021: ['Plum', 'Gold', 'Fuchsia', 'Harbour'],
    2022: ['Pine', 'Gold', 'Pistachio', 'Tobacco'],
    2023: ['Storm', 'Raw titanium', 'Ice', 'Slate roof'],
    2024: ['Cocoa', 'Champagne', 'Apricot', 'Tobacco'],
    2025: ['Petrol', 'Champagne', 'Lagoon', 'Kiln'],
    2026: ['Cherry', 'Raw titanium', 'Flame', 'Kiln'],
  },
};

// prettier-ignore
const pictures: Record<Klass, Wallpaper[]> = {
  entry: ['bloom', 'paper', 'lagoon', 'peaks', 'dunes', 'grid'],
  middle: ['dunes', 'lagoon', 'halo', 'peaks', 'ribbon', 'paper'],
  top: ['orbit', 'ink', 'prism', 'ribbon', 'lagoon', 'halo'],
};

const hexOf = (name: string): Hex =>
  [...catalog.colours, ...catalog.backdrops].find((c) => c.name === name)!.hex;

/** How light a colour looks, 0 to 1. */
const brightness = (hex: Hex) =>
  [0.3, 0.59, 0.11].reduce(
    (sum, share, i) => sum + (share * parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)) / 255,
    0,
  );

export interface Look {
  back: Hex;
  frame: Hex;
  glow: Hex;
  room: Hex;
  /** For a printed logo: whichever of black and white shows up on the back. */
  print: Hex;
  wallpaper: Wallpaper;
}
export function lookOf(year: number, klass: Klass): Look {
  const [back, frame, glow, room] = looks[klass][year]!.map(hexOf) as [Hex, Hex, Hex, Hex];
  const list = pictures[klass];
  const print = brightness(back) > 0.62 ? '#17181a' : '#f4f2ee';
  return { back, frame, glow, room, print, wallpaper: list[year % list.length]! };
}
