import type { Hex } from '../types';
import type { NamedColour } from './types';

/** Every named colour, once. Materials pick theirs from here by name. */
const palette = {
  // Whites, greys and blacks
  'Pure white': '#ffffff',
  'Paper white': '#f4f2ee',
  Chalk: '#e6e3dc',
  Fog: '#d5dade',
  Pebble: '#c2beb5',
  'Cloud grey': '#aeb4ba',
  Zinc: '#888d94',
  Slate: '#5d646d',
  Graphite: '#414449',
  Charcoal: '#2b2c30',
  Ink: '#17181a',
  'True black': '#0c0c0e',

  // Creams and browns
  Linen: '#eee2cd',
  Sand: '#dbc49f',
  Mushroom: '#a59788',
  Camel: '#bd8f58',
  Saddle: '#985a32',
  Cocoa: '#5d3b2a',
  Espresso: '#33231d',

  // Reds
  Blush: '#f4c8bf',
  Coral: '#ff8272',
  Poppy: '#ea3a30',
  'Signal red': '#cc1224',
  Brick: '#a23c2b',
  Cherry: '#8c1329',
  Oxblood: '#521620',

  // Oranges
  Peach: '#ffd9c2',
  Apricot: '#ffb47d',
  Tangerine: '#ff7a45',
  Ember: '#f2663c',
  Flame: '#ff5a2c',
  Rust: '#d8542f',
  Marmalade: '#e0780f',

  // Yellows
  Butter: '#faeaa9',
  Lemon: '#f7e04a',
  Sunflower: '#fabb17',
  Mustard: '#c4932a',

  // Greens
  Pistachio: '#cddb9c',
  Lime: '#b3d930',
  Fern: '#6c9b3c',
  Olive: '#73713a',
  Moss: '#4a5936',
  Sage: '#a6b59c',
  Mint: '#b8e6d0',
  Jade: '#2ea877',
  Emerald: '#0b7a4d',
  'Bottle green': '#12452f',
  Pine: '#1b332c',

  // Teals
  Seafoam: '#88d3c5',
  Lagoon: '#17a5a3',
  Teal: '#0d6c71',
  Petrol: '#12414b',

  // Blues
  Ice: '#d2e7f0',
  Sky: '#8ac6ee',
  Cornflower: '#6893ea',
  Azure: '#1c86e4',
  Cobalt: '#1d4dd1',
  Ultramarine: '#2b2ca8',
  Denim: '#3e5c84',
  Storm: '#647f93',
  Navy: '#182c52',
  Midnight: '#0f172b',

  // Purples
  Lavender: '#d1c6f1',
  Wisteria: '#a591de',
  Iris: '#6b4fd4',
  Grape: '#522882',
  Heather: '#98829d',
  Plum: '#5a2350',
  Aubergine: '#2d1932',

  // Pinks
  Petal: '#f9d9e1',
  Rose: '#ea9db3',
  Bubblegum: '#ff8cbb',
  Fuchsia: '#d91f7c',
  Raspberry: '#ae1c50',
  Mauve: '#b88b9d',

  // Metals
  Silver: '#d6d8db',
  'Raw titanium': '#a59f95',
  Gunmetal: '#50565e',
  Champagne: '#e4d2b3',
  Gold: '#d6ae5e',
  'Rose gold': '#dfa791',
  Brass: '#bf9640',
  Copper: '#b9683c',
  Bronze: '#7b5a3b',

  // Wood, cork and stone
  Birch: '#e3cfab',
  Bamboo: '#d6b174',
  Cork: '#c09567',
  Oak: '#ad7f4c',
  Walnut: '#614230',
  Terracotta: '#c0714f',
} satisfies Record<string, Hex>;

export const colours: NamedColour[] = Object.entries(palette).map(([name, hex]) => ({ name, hex }));

export function shades(...names: (keyof typeof palette)[]): Hex[] {
  return names.map((name) => palette[name]);
}
