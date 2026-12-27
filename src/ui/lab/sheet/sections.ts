import type { ScoreId } from '../../../design/engineering';
import type { StationId } from '../../../design/stations';
import type { PhoneDesign } from '../../../design/types';
import type { EditPhone } from '../../design/panel';
import type { PlaceId } from '../StationRail';

/** What every part of the sheet is given. */
export interface SheetProps {
  design: PhoneDesign;
  edit: EditPhone;
  goTo(place: PlaceId): void;
}

/** The bench where each score is mostly decided. */
export const MADE_AT: Record<ScoreId, StationId> = {
  speed: 'core',
  screen: 'display',
  camera: 'optics',
  battery: 'power',
  build: 'materials',
  comfort: 'drawing',
  extras: 'features',
};
