import { type Box, cutoutPath, type FrontKey, frontLayout } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { AROUND } from './portrait';

/**
 * How a phone stands on the player's own screen: upright, as large as there is room for. Lengths here are
 * CSS pixels, measured from the middle of the phone. When it lies down, the whole of it is turned.
 */
export interface Standing {
  /** CSS pixels for each millimetre. */
  scale: number;
  /** The picture of the phone, with a little room round it for the keys. */
  body: { width: number; height: number };
  /** The lit screen. */
  screen: { left: number; top: number; width: number; height: number; radius: number };
}
/** The pixels that are really drawn. */
export interface Pixels {
  across: number;
  along: number;
}

interface Room {
  width: number;
  height: number;
  /** Real pixels for each CSS pixel. */
  ratio: number;
}

/** The screen may be a little smaller than there is room for, if that makes all its dots the same size. */
const GIVE = 0.8;

export function standIn(
  design: PhoneDesign,
  across: number,
  { width, height, ratio }: Room,
): Standing {
  const { body } = design;
  const { screen } = frontLayout(design);
  const largest = Math.min(width / (body.width + 2), height / (body.height + 2));
  const real = screen.width * largest * ratio;
  const dots = Math.floor(real / across + 0.12);
  const even = dots >= 2 ? (across * dots) / (screen.width * ratio) : largest;
  const scale = even >= largest * GIVE ? Math.min(even, largest * 1.03) : largest;
  return {
    scale,
    body: { width: (body.width + 2 * AROUND) * scale, height: (body.height + 2 * AROUND) * scale },
    screen: { ...upright(screen, scale), radius: screen.radius * scale },
  };
}

/** Nobody sees more pixels than there are, so no more are drawn. */
export function pixelsOf(
  design: PhoneDesign,
  across: number,
  { screen }: Standing,
  ratio: number,
): Pixels {
  const { width, height } = frontLayout(design).screen;
  const seen = Math.min(across, Math.round(screen.width * ratio));
  return { across: seen, along: Math.round((seen * height) / width) };
}

/** How many pixels of the player's screen one pixel of the phone takes. From 2 on it is a dot to be seen. */
export const dotIn = ({ screen }: Standing, { across }: Pixels, ratio: number) =>
  (screen.width * ratio) / across;

/** A part of the front, whose own heights count upwards. */
export const upright = (b: Box, scale: number) => ({
  left: (b.x - b.width / 2) * scale,
  top: (-b.y - b.height / 2) * scale,
  width: b.width * scale,
  height: b.height * scale,
});

/** Keys that lead home, as people of their time knew them. */
const HOME: readonly FrontKey['kind'][] = ['home', 'pill', 'touchHome', 'ball', 'arrows', 'end'];
export const homeKeys = (design: PhoneDesign) => {
  const { keys } = frontLayout(design);
  const best = HOME.find((kind) => keys.some((k) => k.kind === kind));
  return keys.filter((k) => k.kind === best);
};
/** The keys of a full keyboard, below the screen. */
export const letterKeys = (design: PhoneDesign) =>
  frontLayout(design).keys.filter((k) => k.kind === 'letter');

/** The hole or notch in the screen as a path in millimetres. */
export const holeOf = (design: PhoneDesign) =>
  design.display.cutout === 'under' ? '' : cutoutPath(design);

/** Share of the screen at its upper end that a hole or a notch takes away from whatever is drawn there. */
export function holeShare(design: PhoneDesign): number {
  const { screen, cutout } = frontLayout(design);
  if (!cutout) return 0;
  return Math.max(
    0,
    (screen.y + screen.height / 2 - (cutout.y - cutout.height / 2)) / screen.height,
  );
}
