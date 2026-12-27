import box from '../../assets/rooms/box.webp';
import brand from '../../assets/rooms/brand.webp';
import core from '../../assets/rooms/core.webp';
import display from '../../assets/rooms/display.webp';
import drawing from '../../assets/rooms/drawing.webp';
import features from '../../assets/rooms/features.webp';
import garage from '../../assets/rooms/garage.webp';
import materials from '../../assets/rooms/materials.webp';
import optics from '../../assets/rooms/optics.webp';
import power from '../../assets/rooms/power.webp';
import sheet from '../../assets/rooms/sheet.webp';
import software from '../../assets/rooms/software.webp';
import start from '../../assets/rooms/start.webp';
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
  | 'box';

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
};
