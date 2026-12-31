import { type Box, cutoutPath, type FrontKey, frontLayout } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { AROUND } from './portrait';

/**
 * How a phone lies on the player's own screen: on its side, its top to the left, as large as there is
 * room for. Lengths here are CSS pixels, measured from the middle of the phone.
 */
export interface Lying {
  /** CSS pixels for each millimetre. */
  scale: number;
  /** The picture of the phone, with a little room round it for the keys. */
  body: { width: number; height: number };
  /** The lit screen. */
  screen: { left: number; top: number; width: number; height: number; radius: number };
  /** The pixels that are really drawn, along and across. */
  pixels: { along: number; across: number };
}

interface Room {
  width: number;
  height: number;
  /** Real pixels for each CSS pixel. */
  ratio: number;
}

/** The screen may be a little smaller than there is room for, if that makes all its dots the same size. */
const GIVE = 0.8;

export function lieIn(design: PhoneDesign, across: number, { width, height, ratio }: Room): Lying {
  const { body } = design;
  const { screen } = frontLayout(design);
  const largest = Math.min(height / (body.width + 2), width / (body.height + 2));
  const real = screen.width * largest * ratio;
  const dots = Math.floor(real / across + 0.12);
  const even = dots >= 2 ? (across * dots) / (screen.width * ratio) : largest;
  const scale = even >= largest * GIVE ? Math.min(even, largest * 1.03) : largest;
  // Nobody sees more pixels than there are, so no more are drawn.
  const seen = Math.min(across, Math.round(screen.width * scale * ratio));
  const [wide, tall] = [screen.height * scale, screen.width * scale];
  return {
    scale,
    body: { width: (body.height + 2 * AROUND) * scale, height: (body.width + 2 * AROUND) * scale },
    screen: {
      left: -screen.y * scale - wide / 2,
      top: -screen.x * scale - tall / 2,
      width: wide,
      height: tall,
      radius: screen.radius * scale,
    },
    pixels: { along: Math.round((seen * screen.height) / screen.width), across: seen },
  };
}

/** How many pixels of the player's screen one pixel of the phone takes. From 2 on it is a dot to be seen. */
export const dotIn = ({ screen }: Lying, { across }: Lying['pixels'], ratio: number) =>
  (screen.height * ratio) / across;

/** A part of the front as it lies: what was to the right is up, and what was up is to the left. */
export const lying = (b: Box, scale: number) => ({
  left: (-b.y - b.height / 2) * scale,
  top: (-b.x - b.width / 2) * scale,
  width: b.height * scale,
  height: b.width * scale,
});

/** Keys that lead home, as people of their time knew them. */
const HOME: readonly FrontKey['kind'][] = ['home', 'pill', 'touchHome', 'ball', 'arrows', 'end'];
export const homeKeys = (design: PhoneDesign) => {
  const { keys } = frontLayout(design);
  const best = HOME.find((kind) => keys.some((k) => k.kind === kind));
  return keys.filter((k) => k.kind === best);
};

/** The hole or notch in the screen as a path in millimetres, for a drawing that is turned on its side. */
export const holeOf = (design: PhoneDesign) =>
  design.display.cutout === 'under' ? '' : cutoutPath(design);

/** Share of the screen at its left end that a hole or a notch takes away from whatever is drawn there. */
export function holeShare(design: PhoneDesign): number {
  const { screen, cutout } = frontLayout(design);
  if (!cutout) return 0;
  return Math.max(
    0,
    (screen.y + screen.height / 2 - (cutout.y - cutout.height / 2)) / screen.height,
  );
}
