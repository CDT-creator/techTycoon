import type { PhoneDesign } from '../types';
import type { Facts } from './measure';
import type { Work } from './types';

/** Days of development, and how many phones in every hundred come back because of it. */
type Row = readonly [days: number, faults: number];
type Inside = PhoneDesign['inside'];
const NOTHING: Row = [0, 0];

const UNLOCK: Record<Inside['unlock'], Row> = {
  pin: NOTHING,
  home: [5, 0.4],
  rear: [4, 0.2],
  side: [4, 0.3],
  underScreen: [7, 0.5],
  face: [10, 0.4],
  faceAndUnder: [14, 0.8],
};
const SPEAKERS: Record<Inside['speakers'], Row> = {
  mono: NOTHING,
  loud: [1, 0.1],
  stereo: [2, 0.1],
  quad: [5, 0.3],
};
const HAPTICS: Record<Inside['haptics'], Row> = {
  none: NOTHING,
  basic: NOTHING,
  precise: [2, 0.1],
};
/** Seals take tests, and testing them takes phones. */
const WATER: Record<Inside['water'], Row> = {
  none: NOTHING,
  splash: [2, 0],
  ip67: [5, 0.2],
  ip68: [8, 0.3],
};
const BUTTON: Record<PhoneDesign['front']['button'], Row> = {
  none: NOTHING,
  touch: [1, 0.1],
  round: [2, 0.4],
  pill: [2, 0.4],
  keys: [4, 0.5],
  trackball: [4, 1.5],
  arrows: [3, 0.5],
  letters: [6, 0.9],
};
const KEY: Record<PhoneDesign['details']['sideKey'], Row> = {
  none: NOTHING,
  mute: [1, 0.2],
  action: [1, 0.1],
  camera: [2, 0.2],
  both: [3, 0.3],
};

/** What the features add to development. Every one is small, and together they are a month. */
export function workOf({ d, cooling }: Facts): Work {
  const { inside, details, front } = d;
  const rows: Row[] = [
    UNLOCK[inside.unlock],
    SPEAKERS[inside.speakers],
    HAPTICS[inside.haptics],
    WATER[inside.water],
    BUTTON[front.button],
    KEY[details.sideKey],
    details.headphone ? [3, 1] : NOTHING,
    details.stylus ? [8, 0.8] : NOTHING,
    details.simTray ? [1, 0.1] : NOTHING,
    inside.nfc ? [5, 0.1] : NOTHING,
    details.cardSlot ? [2, 0.3] : NOTHING,
    details.openBack ? [2, 0.2] : NOTHING,
    inside.infrared ? [2, 0] : NOTHING,
    inside.fmRadio ? [2, 0.1] : NOTHING,
    d.camera.flash === 'xenon' ? [2, 0.2] : NOTHING,
    d.camera.housing === 'slider' ? [2, 0.4] : NOTHING,
    inside.wireless ? [5, 0.3] : NOTHING,
    cooling.id === 'fan' ? [8, 2] : NOTHING,
  ];
  return {
    days: rows.reduce((sum, [days]) => sum + days, 0),
    faults: rows.reduce((sum, [, faults]) => sum + faults, 0) / 100,
  };
}
