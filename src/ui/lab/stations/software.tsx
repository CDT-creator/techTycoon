import type { Station } from '../station';
import './software.css';
import { PromisePage } from './softwarePromise';
import { hasPast, SystemPage } from './softwareSystem';

/** The desk by the window, at indigo dusk. */
export const software: Station = {
  id: 'software',
  simple: 'front',
  pages: [
    {
      id: 'system',
      label: 'System',
      focus: 'front',
      open: { if: hasPast, else: 'promise' },
      Page: SystemPage,
    },
    { id: 'promise', label: 'Promise', focus: 'front', Page: PromisePage },
  ],
};
