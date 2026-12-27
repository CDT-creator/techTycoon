import type { Station, StationProps } from '../station';
import './materials.css';
import { Shelf } from './materialsShelf';
import { SurfacePage } from './materialsSurface';

const BackPage = (props: StationProps) => <Shelf part="back" {...props} />;
const FramePage = (props: StationProps) => <Shelf part="frame" {...props} />;

/** A cupboard full of samples: what the back and the frame are made of, and how they are finished. */
export const materials: Station = {
  id: 'materials',
  simple: 'back',
  pages: [
    { id: 'back', label: 'Back', focus: 'back', Page: BackPage },
    { id: 'frame', label: 'Frame', focus: 'profile', Page: FramePage },
    { id: 'surface', label: 'Surface', focus: 'back', Page: SurfacePage },
  ],
};
