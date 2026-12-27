import type { Look } from '../../three/surface';
import type { Finish, Hex } from '../types';
import type { Priced } from './prices';

/** Anything the player can pick. Figures are per phone. `priceIn` says what it costs in a year. */
export interface Option extends Priced {
  id: string;
  name: string;
  /** One plain sentence: what you gain and what you give up. */
  blurb: string;
  /** Year it can first be used. */
  year: number;
}

export interface Chip extends Option {
  maker: string;
  /** Where it sat in the market when it came out. */
  tier?: 'budget' | 'mid' | 'flagship';
  /** Manufacturing process in nanometres. */
  node: number;
  cores: number;
  clock: number;
  /** Speed indexes; the best chip of 2026 is about 100 on each. */
  single: number;
  multi: number;
  graphics: number;
  /** Watts at full load. */
  power: number;
  maxRam: number;
}
export interface Panel extends Option {
  kind: 'lcd' | 'oled';
  /** Added thickness in mm. */
  thickness: number;
  /** 0 to 1 */
  contrast: number;
  colour: number;
  /** Relative power use, 1 is typical. */
  power: number;
  maxRefresh: number;
  maxBrightness: number;
  /** Can bend at the edges and hide a camera or fingerprint reader. */
  flexible: boolean;
}
export interface Resolution extends Option {
  /** Pixels across the short side. */
  across: number;
  power: number;
}
export interface Glass extends Option {
  toughness: number;
  scratch: number;
}
export interface Lens extends Option {
  type: 'wide' | 'ultrawide' | 'tele' | 'periscope' | 'macro' | 'mono' | 'depth';
  megapixels: number;
  /** Picture quality index, best of 2026 about 100. */
  quality: number;
  /** Millimetres of depth it needs. */
  depth: number;
  /** Size of the ring compared with the main lens. */
  ring: number;
  /** Optical zoom compared with the main lens. */
  zoom: number;
}
export interface Selfie extends Option {
  megapixels: number;
  quality: number;
}
export interface Material extends Option {
  look: Look;
  finishes: Finish[];
  /** Grams per cubic centimetre. */
  density: number;
  /** 0 to 1 */
  toughness: number;
  /** 0 to 1, how premium it feels. */
  feel: number;
  /** 0 to 1, how well it lets radio and wireless charging through. */
  radio: number;
  /** How well it spreads heat, 0 to 1. */
  heat: number;
  /** Colours that suit it, best first. */
  colours: Hex[];
}
export interface Cooling extends Option {
  /** Watts it can carry away for long periods. */
  watts: number;
  thickness: number;
  weight: number;
}
export interface Modem extends Option {
  generation: number;
  power: number;
}
export interface Amount extends Priced {
  value: number;
  /** One plain sentence, like the blurb of an Option. */
  blurb?: string;
}
export interface PaperStock extends Option {
  roughness: number;
  recycled: boolean;
  tint: Hex | null;
}
export interface BoxItem extends Option {
  weight: number;
}
export interface NamedColour {
  name: string;
  hex: Hex;
}
export interface Logo {
  id: string;
  name: string;
  /** SVG path data on a 100 by 100 grid, filled. */
  path: string;
}
