import box from '../../assets/rooms/box.webp';
import brand from '../../assets/rooms/brand.webp';
import core from '../../assets/rooms/core.webp';
import display from '../../assets/rooms/display.webp';
import drawing from '../../assets/rooms/drawing.webp';
import factory from '../../assets/rooms/factory.webp';
import features from '../../assets/rooms/features.webp';
import garage from '../../assets/rooms/garage.webp';
import materials from '../../assets/rooms/materials.webp';
import newsroom from '../../assets/rooms/newsroom.webp';
import optics from '../../assets/rooms/optics.webp';
import power from '../../assets/rooms/power.webp';
import sheet from '../../assets/rooms/sheet.webp';
import shop from '../../assets/rooms/shop.webp';
import software from '../../assets/rooms/software.webp';
import stage from '../../assets/rooms/stage.webp';
import start from '../../assets/rooms/start.webp';
import testlab from '../../assets/rooms/testlab.webp';
import warehouse from '../../assets/rooms/warehouse.webp';
import type { Hex } from '../../design/types';

export type RoomId =
  | 'drawing'
  | 'materials'
  | 'display'
  | 'optics'
  | 'core'
  | 'power'
  | 'features'
  | 'software'
  | 'brand'
  | 'sheet'
  | 'start'
  | 'garage'
  | 'box'
  | 'testlab'
  | 'factory'
  | 'shop'
  | 'warehouse'
  | 'stage'
  | 'newsroom';

/** A part of a picture, as shares of its width and height, measured from the top left. */
export type Part = readonly [left: number, top: number, right: number, bottom: number];

export interface Room {
  src: string;
  /** The dark side of the room as a flat colour. The controls carry it on, so text lies on it. */
  panel: Hex;
  /** A lighter tone of the panel, for dividers and cards. */
  line: Hex;
  /** The colour of the room's main light, to tint the light on the 3D phone. */
  light: Hex;
  /** A clear accent that can be read on the panel. */
  glow: Hex;
  /** Where a product stands in the light, its foot on the lower edge. Elsewhere at 0.36 of the width. */
  product?: Part;
  /**
   * The calm parts of a picture that runs on across the whole width, for words. Elsewhere the controls lie
   * on the flat side, from 0.6 of the width. Ask `partIn` where a part comes to lie on a screen.
   */
  words?: readonly Part[];
}

/** The pictures come from scripts/rooms, which reads `panel` here to blend each dark side into it. */
export const rooms: Record<RoomId, Room> = {
  drawing: { src: drawing, panel: '#0c2b20', line: '#1f4a3a', light: '#fff1dc', glow: '#5fd19a' },
  materials: {
    src: materials,
    panel: '#3c140c',
    line: '#652c20',
    light: '#ffe4cf',
    glow: '#ff8a5c',
  },
  display: { src: display, panel: '#17191b', line: '#33373b', light: '#eef6f6', glow: '#ffb765' },
  optics: { src: optics, panel: '#2a1029', line: '#4c264a', light: '#fbeef6', glow: '#ec8fd8' },
  core: { src: core, panel: '#2f1d06', line: '#543a16', light: '#ffecc4', glow: '#ffb52e' },
  power: { src: power, panel: '#06292e', line: '#184b51', light: '#eaf7f4', glow: '#3fd6c6' },
  features: { src: features, panel: '#25230a', line: '#47431c', light: '#fff4d2', glow: '#e3c63a' },
  software: { src: software, panel: '#16183a', line: '#2f3360', light: '#ffeadb', glow: '#9aa5ff' },
  brand: { src: brand, panel: '#3c0c1e', line: '#66223c', light: '#fff0f0', glow: '#ff7aa6' },
  sheet: { src: sheet, panel: '#1b2229', line: '#374450', light: '#fff0da', glow: '#f0cf94' },
  start: { src: start, panel: '#2c180d', line: '#523322', light: '#ffe6c8', glow: '#ff9d4d' },
  garage: { src: garage, panel: '#221914', line: '#45362c', light: '#ffe6c8', glow: '#ffb25e' },
  box: { src: box, panel: '#321f0e', line: '#593e24', light: '#f3f6f8', glow: '#e9a860' },
  testlab: { src: testlab, panel: '#0b3533', line: '#235653', light: '#eefaf5', glow: '#8aecd2' },
  factory: { src: factory, panel: '#0f263c', line: '#2a4760', light: '#f2f6fb', glow: '#ffb545' },
  shop: { src: shop, panel: '#14320f', line: '#305427', light: '#fff3d8', glow: '#a8dd66' },
  warehouse: {
    src: warehouse,
    panel: '#332b1b',
    line: '#574b34',
    light: '#f6f4ea',
    glow: '#ecd291',
  },
  stage: {
    src: stage,
    panel: '#0b0a10',
    line: '#2f2c38',
    light: '#fff4e0',
    glow: '#ffdb94',
    // The beam falls in the middle. The audience begins at 0.72 of the height.
    product: [0.34, 0, 0.58, 0.655],
    words: [
      [0, 0, 0.29, 0.6],
      [0.63, 0, 1, 0.6],
    ],
  },
  newsroom: {
    src: newsroom,
    panel: '#1a1b22',
    line: '#3b3d48',
    light: '#ffeed6',
    glow: '#ff9a80',
    // The lamp and the papers are on the left, a small window high up on the right.
    words: [
      [0.56, 0, 1, 1],
      [0.44, 0.5, 1, 1],
    ],
  },
};

/** Width of a picture for each unit of its height. The garage has its own, in home/garage/place.ts. */
const SHAPE = 1600 / 740;
/** How app.css slides a picture that is wider than the screen. */
const SLIDE = 0.3;

/**
 * Where a part of a picture lies on the screen, in pixels. The picture always covers the screen, so some of a
 * part may be cut off. This is what is left of it.
 */
export function partIn(part: Part, screen: { width: number; height: number }) {
  const wide = Math.max(screen.width, screen.height * SHAPE);
  const tall = wide / SHAPE;
  const across = (share: number) =>
    within((screen.width - wide) * SLIDE + share * wide, screen.width);
  const down = (share: number) => within((screen.height - tall) / 2 + share * tall, screen.height);
  const [left, top] = [across(part[0]), down(part[1])];
  return { left, top, width: across(part[2]) - left, height: down(part[3]) - top };
}

const within = (place: number, end: number) => Math.min(Math.max(place, 0), end);
