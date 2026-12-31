import { type Look, lookIn } from '../../design/selwick';
import type { PhoneDesign } from '../../design/types';
import { cloth } from './fronts/cloth';
import { faceOn, type Front, roomOn, unitOf } from './fronts/face';
import { loom } from './fronts/loom';
import { margin } from './fronts/margin';
import { satin } from './fronts/satin';
import { seal } from './fronts/seal';
import { slips } from './fronts/slips';
import { tape } from './fronts/tape';
import { canvas } from './papers/sheet';
import { paintWallpaper } from './screenPapers';

const fronts: Record<Look['id'], Front> = { cloth, satin, tape, margin, slips, loom };

const KEPT = 3;
const papers = new Map<string, HTMLCanvasElement>();
/**
 * The wallpaper alone, as it lies under the words of its look. It takes longest, and stays the
 * same while the panel or the cutout changes, so it is kept.
 */
export function paintPaper(c: CanvasRenderingContext2D, w: number, h: number, design: PhoneDesign) {
  const { wallpaper, wallpaperColour } = design.display;
  const low = Math.round(fronts[lookIn(design).id].low({ c, w, h, u: unitOf(w, h) }));
  const key = [wallpaper, wallpaperColour, w, h, low].join();
  let paper = papers.get(key);
  if (!paper) {
    const fresh = canvas(w, h);
    paintWallpaper(fresh, w, h, wallpaper, wallpaperColour, low);
    papers.set(key, (paper = fresh.canvas));
    if (papers.size > KEPT) papers.delete(papers.keys().next().value!);
  }
  c.drawImage(paper, 0, 0);
}

/** The lock screen of Selwick, in the look that the phone came with. */
export function paintFace(design: PhoneDesign, w: number, h: number): CanvasRenderingContext2D {
  const c = canvas(w, h);
  paintPaper(c, w, h, design);
  const face = faceOn(c, w, h, design);
  fronts[lookIn(design).id].paint(face);
  const { unlock } = design.inside;
  if (unlock === 'underScreen' || unlock === 'faceAndUnder') seal(face);
  return c;
}

/** Where the ribbon hangs on that lock screen. */
export function ribbonOn(design: PhoneDesign, c: CanvasRenderingContext2D, w: number, h: number) {
  const { eyelet } = roomOn(design);
  return fronts[lookIn(design).id].hangs({
    c,
    w,
    h,
    u: unitOf(w, h),
    eyelet: eyelet && eyelet * w,
  });
}
