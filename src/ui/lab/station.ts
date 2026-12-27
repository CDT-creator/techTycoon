import type { ComponentType } from 'react';
import type { StationId } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import type { EditPhone } from '../design/panel';

/** How much a station shows: ready-made answers, every choice, or the fine figures too. */
export type Depth = 'simple' | 'detailed' | 'expert';

/** What the controls of a station are given. */
export interface StationProps {
  design: PhoneDesign;
  edit: EditPhone;
  /** Turn the camera to a part of the phone. */
  look(focus: Focus): void;
  /** True where the player asked for the fine figures. */
  expert: boolean;
}

/** One page of a station. A station has two to five. */
export interface StationPage {
  id: string;
  label: string;
  /** What the camera turns to when the page opens. */
  focus: Focus;
  Page: ComponentType<StationProps>;
}
export interface Station {
  id: StationId;
  /** What the camera stays on while only the ready-made answers show: whatever they change most. */
  simple: Focus;
  pages: StationPage[];
}
