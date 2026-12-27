import type { Hex, Wallpaper } from '../../design/types';
import { grid, paper, plain } from './papers/cut';
import { dunes, peaks } from './papers/land';
import { halo, orbit, prism } from './papers/light';
import type { Paint } from './papers/sheet';
import { bloom, ribbon } from './papers/silk';
import { tonesOf } from './papers/tones';
import { ink, lagoon } from './papers/water';

const paints: Record<Wallpaper, Paint> = {
  ribbon,
  dunes,
  bloom,
  orbit,
  paper,
  peaks,
  prism,
  ink,
  lagoon,
  grid,
  halo,
  plain,
};

/** Paints a wallpaper on a canvas of any size. Menus use it for their thumbnails, without words. */
export function paintWallpaper(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  wallpaper: Wallpaper,
  colour: Hex,
  low = 0,
) {
  c.save();
  paints[wallpaper]({ c, w, h, low, ...tonesOf(colour) });
  c.restore();
}
