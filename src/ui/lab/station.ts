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

/** Something with a year in which it can first be had. */
export interface Dated {
  id: string;
  year: number;
}

/** One page of a station. A station has up to five. */
export interface StationPage {
  id: string;
  label: string;
  /**
   * Whether there is anything on it to choose for this phone, where that depends on the year.
   * What still matters of a page that is left out stands on the page named in `else`.
   */
  open?: { if(design: PhoneDesign): boolean; else: string };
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
