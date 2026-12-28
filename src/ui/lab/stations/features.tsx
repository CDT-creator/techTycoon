import '../../design/parts.css';
import type { Station } from '../station';
import './features.css';
import { ExtrasPage } from './featuresExtras';
import { KeysPage } from './featuresKeys';
import { SoundPage } from './featuresSound';
import { opensManyWays, UnlockPage } from './featuresUnlock';
import { canBeSealed, WaterPage } from './featuresWater';

/** The olive test room, sorted by what a buyer needs. */
export const features: Station = {
  id: 'features',
  simple: 'bottom',
  pages: [
    {
      id: 'unlock',
      label: 'Unlock',
      focus: 'reader',
      open: { if: opensManyWays, else: 'extras' },
      Page: UnlockPage,
    },
    {
      id: 'water',
      label: 'Water',
      focus: 'bottom',
      open: { if: canBeSealed, else: 'extras' },
      Page: WaterPage,
    },
    { id: 'sound', label: 'Sound', focus: 'bottom', Page: SoundPage },
    { id: 'keys', label: 'Keys', focus: 'keys', Page: KeysPage },
    { id: 'extras', label: 'Extras', focus: 'bottom', Page: ExtrasPage },
  ],
};
