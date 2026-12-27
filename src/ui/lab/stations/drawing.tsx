import type { Station } from '../station';
import './drawing.css';
import { EdgesPage } from './drawingEdges';
import { SizePage } from './drawingSize';
import { ThicknessPage } from './drawingThickness';

/** Where the outline is drawn: how large, how thick and what its edges are like. */
export const drawing: Station = {
  id: 'drawing',
  simple: 'size',
  pages: [
    { id: 'size', label: 'Size', focus: 'size', Page: SizePage },
    { id: 'thickness', label: 'Thickness', focus: 'profile', Page: ThicknessPage },
    { id: 'edges', label: 'Edges', focus: 'profile', Page: EdgesPage },
  ],
};
