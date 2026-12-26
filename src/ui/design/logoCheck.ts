import type { Hex, PhoneDesign } from '../../design/types';
import { contrast } from '../kit/colour';
import { patch } from './panel';

/** Why a logo would hardly show, and what would put it right. */
export interface LogoTrouble {
  text: string;
  fix: { label: string; apply(d: PhoneDesign): PhoneDesign };
}

const DARK: Hex = '#17181a';
const PALE: Hex = '#f4f2ee';
/** Least contrast with the back. Foil catches some light of its own, and a mirror always shows. */
const LEAST = { print: 1.5, foil: 1.2, mirror: 0, glow: 1.35 };

export function logoTrouble({ brand, back }: PhoneDesign): LogoTrouble | null {
  if (brand.place === 'none') return null;
  const better = contrast(back.colour, DARK) > contrast(back.colour, PALE) ? DARK : PALE;
  if (brand.finish === 'engraved') {
    // A cut only shows by its shadow, and there is none on black.
    if (contrast(back.colour, '#000000') > 1.7) return null;
    return {
      text: 'Cut into a back this dark, the logo will hardly show.',
      fix: { label: 'Use foil', apply: patch('brand', { finish: 'foil', colour: '#d6d8db' }) },
    };
  }
  if (contrast(brand.colour, back.colour) >= LEAST[brand.finish]) return null;
  return {
    text: 'The logo is almost the colour of the back, so it will hardly show.',
    fix: {
      label: better === DARK ? 'Make it dark' : 'Make it pale',
      apply: patch('brand', { colour: better }),
    },
  };
}
