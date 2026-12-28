import type { Station } from '../station';
import './brand.css';
import { ColourPage } from './brandColour';
import { LogoPage } from './brandLogo';
import { NamePage } from './brandName';
import { PatternPage } from './brandPattern';
import { ScreenPage } from './brandScreen';
import { hasPatterns } from './offers';

/** The playground: colour, pattern, logo, wallpaper and the name. Nearly free, and straight on the phone. */
export const brand: Station = {
  id: 'brand',
  simple: 'back',
  pages: [
    { id: 'colour', label: 'Colour', focus: 'back', Page: ColourPage },
    {
      id: 'pattern',
      label: 'Pattern',
      focus: 'back',
      open: { if: hasPatterns, else: 'colour' },
      Page: PatternPage,
    },
    { id: 'logo', label: 'Logo', focus: 'back', Page: LogoPage },
    { id: 'screen', label: 'Screen', focus: 'front', Page: ScreenPage },
    { id: 'name', label: 'Name', focus: 'whole', Page: NamePage },
  ],
};
