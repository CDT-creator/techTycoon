import type { Company, PhoneDesign } from './types';

/** Every dial that can be compared with the rest of the market. */
export type DialId =
  | 'width'
  | 'height'
  | 'thickness'
  | 'resolution'
  | 'refresh'
  | 'brightness'
  | 'borders'
  | 'bump'
  | 'ram'
  | 'storage'
  | 'battery'
  | 'charge'
  | 'wireless'
  | 'support';

/** Where the phones on sale in a year stand on one dial, in the dial's own unit. */
export interface Band {
  /** The value a phone of each class usually has. Rising, except where less is better. */
  entry: number;
  middle: number;
  top: number;
  /** The rival furthest ahead. */
  leader: { value: number; phone: PhoneDesign; company: Company } | null;
}
export declare function bandOf(dial: DialId, year: number): Band;
export declare function valueOf(dial: DialId, design: PhoneDesign): number;
/** The same phone with one dial moved. Nothing else is changed to make it fit. */
export declare function withValue(dial: DialId, value: number): (d: PhoneDesign) => PhoneDesign;

/** What a change does to the figures that matter, for "catching up costs this much". */
export interface Price {
  cost: number;
  weight: number;
  hours: number;
  /** Millimetres the body would have to grow, 0 if it fits. */
  thicker: number;
}
export declare function priceOf(design: PhoneDesign, changed: PhoneDesign): Price;
