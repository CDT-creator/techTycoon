import { Box3, type Object3D, Vector3 } from 'three';
import { cameraLayout } from '../../design/layout';
import { bandOf } from '../../design/market';
import type { PhoneDesign, Unlock } from '../../design/types';
import { aim, type View } from '../view';
import type { Flaw } from './flaws';
import { keysShown, readerKey } from './keys';
import type { BodyShape } from './shape';
import { isSpot, type Lit, type Spot, viewOfSpot } from './spotlight';

/**
 * Something to look at. `size` is the whole phone among others of its year, `lenses` the camera
 * and nothing else, and `reader` whatever opens it. `lid` is the edge along which
 * the back of a prototype stands open, `lying` is a phone on its side, as somebody picks it up, and
 * `flaw` is the place where the factory has gone wrong.
 */
export type Focus =
  | 'whole'
  | 'size'
  | 'front'
  | 'back'
  | 'profile'
  | 'camera'
  | 'lenses'
  | 'top'
  | 'bottom'
  | 'keys'
  | 'reader'
  | 'screen'
  | 'logo'
  | 'inside'
  | 'lid'
  | 'lying'
  | 'flaw'
  | Spot;

/** The phone as it stands on the stage. */
export interface Posed {
  design: PhoneDesign;
  shape: BodyShape;
  /** How far the back travels when the phone is apart, and the glass over the screen, in mm. */
  behind: number;
  ahead: number;
  lit: Lit | null;
  logo?: Object3D;
  flaw?: Flaw | null;
}

const MM = 0.1;
const at = (x: number, y: number, z = 0) => new Vector3(x, y, z);

/** Where each way of opening a phone is seen. */
const READER: Record<Unlock, 'front' | 'back' | 'side'> = {
  pin: 'front',
  home: 'front',
  rear: 'back',
  side: 'side',
  underScreen: 'front',
  face: 'front',
  faceAndUnder: 'front',
};

/** Where to put the camera to look at a part. */
export function viewOf(part: Focus, phone: Posed): View {
  const { design, shape, ahead, behind } = phone;
  const [w, h, t] = [shape.width * MM, shape.height * MM, shape.half * 2 * MM];
  // Stand on the side where the camera is, so it is near and its rings catch the light.
  const side = design.camera.place === 'right' ? 1 : -1;
  if (isSpot(part)) return phone.lit ? viewOfSpot(phone.lit, part, side) : viewOf('inside', phone);
  switch (part) {
    case 'whole':
      return aim(at(0, 0), -0.5, 0.12, w + t + 1, h * 1.07);
    case 'size': {
      // As far away as suits the largest phones of the year, so that growing is seen as growing.
      const [wide, tall] = (['width', 'height'] as const).map(
        (dial) => bandOf(dial, design).top * LARGE * MM,
      );
      return aim(at(0, 0), -0.5, 0.12, Math.max(w, wide!) + t + 1, Math.max(h, tall!) * 1.05);
    }
    case 'front':
      return aim(at(0, 0), -0.2, 0.06, w + t + 1, h * 1.07);
    case 'screen':
      return aim(at(0, 0), 0, 0, w + 0.8, h * 1.05);
    case 'back':
      return aim(at(0, 0), Math.PI + side * 0.42, 0.1, w + t + 1, h * 1.07);
    case 'profile':
      return edgeOn(shape, (h / 2 - 2.3) / MM, 1);
    case 'camera': {
      const { y, height } = cameraLayout(design).bounds;
      const turn = 0.52;
      // The phone from one edge to the other: it has an outline then, and nothing of it is
      // left over to disappear behind the figures or the view keys.
      const wide = w * Math.cos(turn) + t * Math.sin(turn);
      return aim(
        // No higher than this, or half the stage above the phone is empty.
        at(0, Math.min(y * MM, h / 2 - w * 0.66), -t / 2),
        Math.PI + side * turn,
        0.16,
        wide * NEARER + 0.9,
        Math.max(3.6, height * MM + 1.6),
      );
    }
    case 'lenses': {
      const { lenses, flash } = cameraLayout(design);
      const eyes = flash ? [...lenses, flash] : lenses;
      const [left, right] = reach(eyes.map(({ x, r }) => [x, r]));
      const [low, high] = reach(eyes.map(({ y, r }) => [y, r]));
      // As near to a small camera as to an ordinary one, so that it looks small.
      const window = Math.max(CLOSE, Math.max(right - left, high - low) * MM + 1);
      const middle = at((-(left + right) / 2) * MM, ((low + high) / 2) * MM, -t / 2);
      return aim(middle, Math.PI + side * 0.36, 0.14, window, window);
    }
    case 'top':
      return aim(at(0, h / 2 - DOWN, t / 2), -0.34, 0.92, w * 1.16, 9);
    case 'bottom':
      return aim(at(0, DOWN - h / 2, t / 2), -0.34, -0.92, w * 1.16, 9);
    case 'keys': {
      const { side: on, keys } = keysShown(design);
      if (on === 'both') return aim(at(0, 0), 0, 0.04, w + 1.4, h * 1.07);
      const ends = keys.flatMap((k) => [k.at - k.length / 2, k.at + k.length / 2]);
      if (!ends.length) return edgeOn(shape, 20, on === 'left' ? -1 : 1);
      const [low, high] = [Math.min(...ends), Math.max(...ends)];
      return edgeOn(shape, (low + high) / 2, on === 'left' ? -1 : 1, (high - low) * MM + 2.2);
    }
    case 'reader': {
      const seen = READER[design.inside.unlock];
      if (seen !== 'side') return viewOf(seen, phone);
      const { side: on, keys } = readerKey(design);
      return edgeOn(shape, keys[0]?.at ?? 20, on === 'left' ? -1 : 1);
    }
    case 'logo': {
      const { point, width } = markSpot(phone);
      return aim(point, Math.PI + side * 0.3, 0.14, width + 2.4, Math.max(4.2, width * 0.9));
    }
    case 'flaw':
      return phone.flaw?.view ?? viewOf('back', phone);
    case 'lying':
      return aim(at(0, 0), -0.3, 0.3, h + 2.4, w + 3.4);
    case 'lid': {
      const wide = w * Math.cos(INTO_GAP) + t * Math.sin(INTO_GAP);
      return aim(
        at((-side * w) / 2, h * 0.16, -t / 2),
        Math.PI + side * INTO_GAP,
        0.2,
        wide + 3.4,
        Math.max(7.2, h * 0.68),
      );
    }
    case 'inside': {
      const turn = 1.02;
      const [front, back] = [ahead * MM, behind * MM];
      // The far end looks smaller, so the middle of the picture is nearer the back.
      const wide = (front + back) * Math.sin(turn) + w * Math.cos(turn) * 1.3;
      return aim(at(0, 0, (front - back) * 0.56), Math.PI + side * turn, 0.26, wide, h * 1.2);
    }
  }
}

/** How far to walk round a phone, from its back, to look into the gap under a back that stands open. */
const INTO_GAP = 1.16;

/** How far from its end a phone is looked at from above or below, so that it fills the stage. */
const DOWN = 5;
/** The largest phone there is room for on the stage, next to the top phone of the year. */
const LARGE = 1.12;
/** Centimetres of the back in a picture of the lenses alone. */
const CLOSE = 2.7;
/** From the lowest to the highest point of circles that lie `at` a place and are `r` in radius. */
const reach = (circles: [at: number, r: number][]) =>
  [
    Math.min(...circles.map(([at, r]) => at - r)),
    Math.max(...circles.map(([at, r]) => at + r)),
  ] as const;
/** From this near, the closer edge of a turned phone looks this much larger. */
const NEARER = 1.06;

/**
 * How far to walk round a phone to look at its edge, in radians. The front is only a sliver then.
 * Turned a little less, the glass would mirror one of the strip lights.
 */
export const EDGE_ON = 1.42;

/** Along a side of the phone at some height in millimetres. */
function edgeOn({ width, half }: BodyShape, y: number, side: 1 | -1, tall = 5.2): View {
  const wide = width * MM * Math.cos(EDGE_ON) + half * 2 * MM * Math.sin(EDGE_ON);
  const near = at((side * width * MM) / 2, y * MM);
  const view = aim(near, side * EDGE_ON, 0.24, wide + 1.1, Math.max(5.2, tall));
  // The edge itself lies to one side of the glass, and both are to be in the picture.
  return { ...view, x: side * 0.3 };
}

/** Views in which the screen is only a sliver beside what matters. */
export const isEdgeOn = ({ yaw, pitch }: View) =>
  Math.abs(Math.sin(yaw)) > 0.95 || Math.abs(pitch) > 0.8;

/** Middle and width of the logo, or of the back when there is none. */
function markSpot({ logo, shape }: Posed): { point: Vector3; width: number } {
  const box = new Box3();
  logo?.updateWorldMatrix(true, true);
  if (logo?.children.length) box.setFromObject(logo.children[logo.children.length - 1]!);
  if (box.isEmpty()) return { point: at(0, 0), width: shape.width * MM * 0.6 };
  const point = box.getCenter(new Vector3());
  return { point, width: Math.max(3, box.max.x - box.min.x) };
}
