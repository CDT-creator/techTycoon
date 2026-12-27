import { catalog } from '../../../design/catalog';
import type { Hex, PhoneDesign } from '../../../design/types';
import { logoTrouble } from '../../design/logoCheck';
import { paint } from '../../design/paint';
import { patch } from '../../design/panel';

/** Four colours that get on, to put on a phone in one go. */
export interface Colourway {
  id: string;
  name: string;
  back: Hex;
  second: Hex;
  frame: Hex;
  keys: Hex;
}

const hexOf = (name: string): Hex => catalog.colours.find((c) => c.name === name)!.hex;

// prettier-ignore
const MIXES: [name: string, back: string, second: string, frame: string, keys: string][] = [
  ['Snow', 'Pure white', 'Fog', 'Silver', 'Silver'],
  ['Night shift', 'True black', 'Graphite', 'Gunmetal', 'Gunmetal'],
  ['Post box', 'Signal red', 'Cherry', 'Signal red', 'Pure white'],
  ['Harbour', 'Navy', 'Lagoon', 'Silver', 'Tangerine'],
  ['Pistachio', 'Pistachio', 'Fern', 'Champagne', 'Champagne'],
  ['Marzipan', 'Linen', 'Apricot', 'Rose gold', 'Rose gold'],
  ['Swimming pool', 'Seafoam', 'Azure', 'Pure white', 'Sunflower'],
  ['Orchard', 'Bottle green', 'Lime', 'Brass', 'Brass'],
  ['Thistle', 'Wisteria', 'Grape', 'Silver', 'Grape'],
  ['Taxi', 'Sunflower', 'Ink', 'Ink', 'Sunflower'],
  ['Sorbet', 'Bubblegum', 'Peach', 'Pure white', 'Bubblegum'],
  ['Old penny', 'Espresso', 'Copper', 'Copper', 'Copper'],
  ['Blueprint', 'Cobalt', 'Ice', 'Silver', 'Cobalt'],
  ['Beetroot', 'Raspberry', 'Plum', 'Rose gold', 'Rose gold'],
];
export const colourways: Colourway[] = MIXES.map(([name, back, second, frame, keys]) => ({
  id: name,
  name,
  back: hexOf(back),
  second: hexOf(second),
  frame: hexOf(frame),
  keys: hexOf(keys),
}));

/**
 * Paints the whole phone. The camera plate follows the back, as it does under a single
 * brush, and a logo that would be lost on the new back is changed so that it shows.
 */
export const wear =
  ({ back, second, frame, keys }: Colourway) =>
  (d: PhoneDesign): PhoneDesign => {
    const painted = paint('frame', frame)(paint('back', back)(d));
    const next = patch('details', { keyColour: keys })(patch('back', { colour2: second })(painted));
    return logoTrouble(next)?.fix.apply(next) ?? next;
  };

export const wears = ({ back, second, frame, keys }: Colourway, d: PhoneDesign) =>
  d.back.colour === back &&
  d.back.colour2 === second &&
  d.frame.colour === frame &&
  d.details.keyColour === keys;
