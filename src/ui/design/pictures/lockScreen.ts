import { useMemo } from 'react';
import type { Shelves } from '../../../design/days';
import { screenBox } from '../../../design/layout';
import { lookIn } from '../../../design/selwick';
import { template } from '../../../design/templates';
import type { Hex, PhoneDesign, Wallpaper } from '../../../design/types';
import { type GameState, useGame } from '../../../state/store';
import { roomOn } from '../../../three/phone/fronts/face';
import { paintFace } from '../../../three/phone/screenFace';
import type { Pen } from './brushes';
import { blank } from './painted';
import { REST } from './whole';

/*
 * Small pictures of the lock screen, painted by the same hand as the screen of the 3D phone.
 */

const onBench = ({ stack, designs }: GameState): Shelves => {
  const screen = stack.at(-1)!;
  return ('id' in screen && designs.find((d) => d.id === screen.id)) || REST;
};
/** The day of the phone on the bench. Drawings get only parts of it, and the lock screen goes by the day. */
export function useDayOnBench(): Shelves {
  const year = useGame((s) => onBench(s).year);
  const day = useGame((s) => onBench(s).day);
  return useMemo(() => ({ year, day }), [year, day]);
}

/**
 * An ordinary phone of a year, without a hole in its screen, and with somebody's own wallpaper. The
 * day only decides how its lock screen looks.
 */
export function ordinary(
  { year, day }: Shelves,
  wallpaper: Wallpaper,
  wallpaperColour: Hex,
): PhoneDesign {
  const phone = template(year, 'middle');
  const display = { ...phone.display, cutout: 'none' as const, wallpaper, wallpaperColour };
  return { ...phone, ...(day && { day }), display };
}

/** How tall a screen is for its width. */
export function shapeOf(design: PhoneDesign): number {
  const { width, height } = screenBox(design);
  return height / width;
}

/** Painted larger than it is shown, so that small words turn into even lines. */
export function paintLockScreen(c: Pen, design: PhoneDesign, w: number, h: number) {
  const face = paintFace(design, Math.round(w * 2), Math.round(h * 2));
  c.imageSmoothingQuality = 'high';
  c.drawImage(face.canvas, 0, 0, w, h);
}

/** Sharp enough for the widest drawing, which shows only the top of a phone. */
const WIDE = 320;
const kept = new Map<string, string>();
/** The lock screen as a picture that a drawing in SVG can hold. */
export function lockScreenUrl(design: PhoneDesign): string {
  const { display, inside, year } = design;
  // In steps, so that a slider for the borders does not paint a new one each time.
  const tall = Math.round((shapeOf(design) * WIDE) / 16) * 16;
  const { wallpaper, wallpaperColour } = display;
  const key = JSON.stringify([
    wallpaper,
    wallpaperColour,
    year,
    lookIn(design).id,
    inside.unlock,
    tall,
    roomOn(design),
  ]);
  let url = kept.get(key);
  if (!url) {
    const c = blank(WIDE, tall);
    c.drawImage(paintFace(design, WIDE, tall).canvas, 0, 0);
    kept.set(key, (url = c.canvas.toDataURL('image/jpeg', 0.88)));
    if (kept.size > 16) kept.delete(kept.keys().next().value!);
  }
  return url;
}
