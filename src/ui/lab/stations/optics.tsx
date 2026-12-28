import type { Station } from '../station';
import './display.css';
import './optics.css';
import { FrontPage } from './opticsFront';
import { HousingPage } from './opticsHousing';
import { LayoutPage } from './opticsLayout';
import { LensesPage } from './opticsLenses';
import { mayHavePair } from './opticsRules';
import { TestPage } from './opticsTest';

/** The plum room, with the back of the phone close under the lamp. */
export const optics: Station = {
  id: 'optics',
  simple: 'camera',
  pages: [
    { id: 'lenses', label: 'Lenses', focus: 'camera', Page: LensesPage },
    {
      id: 'layout',
      label: 'Layout',
      focus: 'camera',
      open: { if: mayHavePair, else: 'housing' },
      Page: LayoutPage,
    },
    { id: 'housing', label: 'Housing', focus: 'camera', Page: HousingPage },
    { id: 'front', label: 'Front', focus: 'screen', Page: FrontPage },
    { id: 'test', label: 'Test shot', focus: 'screen', Page: TestPage },
  ],
};
