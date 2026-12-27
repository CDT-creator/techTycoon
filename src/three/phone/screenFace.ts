import { type Look, lookIn } from '../../design/selwick';
import type { PhoneDesign } from '../../design/types';
import { cloth } from './fronts/cloth';
import { type Face, faceOn } from './fronts/face';
import { loom } from './fronts/loom';
import { margin } from './fronts/margin';
import { satin } from './fronts/satin';
import { seal } from './fronts/seal';
import { slips } from './fronts/slips';
import { tape } from './fronts/tape';
import { canvas } from './papers/sheet';
import { paintWallpaper } from './screenPapers';

const paint: Record<Look['id'], (face: Face) => void> = { cloth, satin, tape, margin, slips, loom };

const KEPT = 3;
const papers = new Map<string, HTMLCanvasElement>();
/** The wallpaper takes longest, and stays the same while the year, the panel or the cutout changes. */
function paperOf({ display }: PhoneDesign, w: number, h: number): HTMLCanvasElement {
  const { wallpaper, wallpaperColour } = display;
  const key = [wallpaper, wallpaperColour, w, h].join();
  let paper = papers.get(key);
  if (!paper) {
    const c = canvas(w, h);
    paintWallpaper(c, w, h, wallpaper, wallpaperColour);
    papers.set(key, (paper = c.canvas));
    if (papers.size > KEPT) papers.delete(papers.keys().next().value!);
  }
  return paper;
}

/** The lock screen of Selwick, in the look of the phone's year. */
export function paintFace(design: PhoneDesign, w: number, h: number): CanvasRenderingContext2D {
  const c = canvas(w, h);
  c.drawImage(paperOf(design, w, h), 0, 0);
  const face = faceOn(c, w, h, design);
  paint[lookIn(design.year).id](face);
  const { unlock } = design.inside;
  if (unlock === 'underScreen' || unlock === 'faceAndUnder') seal(face);
  return c;
}
