import type { StationId } from './stations';
import type { PhoneDesign } from './types';

/** Where a phone, or one part of it, stands in the market of its year. */
export type Klass = 'entry' | 'middle' | 'top';

/** A sound, ordinary phone of a year and class. Worked out once, so copy it before keeping it. */
export declare function template(year: number, klass: Klass): PhoneDesign;

/** A ready-made answer for a whole station: the simple way to design. */
export interface Preset {
  id: string;
  name: string;
  /** One sentence: what you gain and what you give up. */
  blurb: string;
  apply(d: PhoneDesign): PhoneDesign;
}
/** Three to five for each station, all of them possible to build on this phone in this year. */
export declare function presetsFor(station: StationId, design: PhoneDesign): Preset[];
