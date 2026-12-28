import type { Object3D } from 'three';
import { Box3 } from 'three';
import * as back from './back';
import type { Flaw, Subject } from './flaw';
import * as front from './front';

export type { Flaw } from './flaw';

type Shown = (s: Subject) => Flaw | null;

/** The faults that have a picture of their own, by their ids in `business/work/faults.ts`. */
const flaws: Record<string, Shown> = {
  seam: front.seam,
  lift: front.lift,
  line: front.line,
  leak: front.leak,
  reader: front.reader,
  key: front.key,
  ball: front.ball,
  bulge: back.bulge,
  chip: back.chip,
  shrink: back.shrink,
  shades: back.shades,
  scratch: back.scratch,
  crooked: back.crooked,
  rail: back.rail,
  creak: back.creak,
};

export const hasPicture = (id: string) => id === 'rubs' || id in flaws;

/** How a fault looks on this phone. Null where there is nothing to see, and the part itself has to do. */
export function flawOf(id: string, subject: Subject, brand?: Object3D): Flaw | null {
  if (id === 'rubs') return back.rubs({ ...subject, logo: logoIn(brand) });
  return flaws[id]?.(subject) ?? null;
}

/** Where the logo is on the back, as seen from behind. The last thing in the group: small print comes first. */
function logoIn(brand?: Object3D) {
  const mark = brand?.children.at(-1);
  if (!mark) return null;
  // Its own place, and not that in the scene: the back may be on its way somewhere.
  const box = new Box3().setFromObject(mark.clone(false));
  if (box.isEmpty()) return null;
  const { min, max } = box;
  return {
    x: (min.x + max.x) / 2,
    y: (min.y + max.y) / 2,
    width: max.x - min.x,
    height: max.y - min.y,
  };
}
