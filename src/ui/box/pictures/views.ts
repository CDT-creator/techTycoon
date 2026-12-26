import { Box3, Vector3 } from 'three';
import type { BoxDesign, BoxStyle, PhoneDesign } from '../../../design/types';
import { boxSize } from '../../../three/box/size';
import { frame } from '../../../three/box/view';
import type { View } from '../../../three/studio';

/** Close-ups the box model has no view for. All are for a shut box unless they say otherwise. */

/** The upper part of the box. The rest runs on under the panel. */
export function upperPart(d: PhoneDesign, yaw: number, pitch: number, from = -0.12): View {
  const { w, h, d: deep } = boxSize(d);
  const part = new Box3(
    new Vector3(-w / 2, h * from, -deep / 2),
    new Vector3(w / 2, h / 2, deep / 2),
  );
  return frame(part, yaw, pitch, 1.08);
}

/** Where the small print is: round the back of a tube, on the left of everything else. */
export const wordsYaw = (style: BoxStyle) => (style === 'tube' ? Math.PI - 0.24 : -1.14);

/** The phone in its tray with the lid off, from nearly straight above. */
export function overTray(d: PhoneDesign): View {
  const { w, h, d: deep } = boxSize(d);
  // A little further back than the base, to see where the message begins.
  const base = new Box3(
    new Vector3(-w / 2, -h / 2, -h * 0.62),
    new Vector3(w / 2, deep - h / 2, h / 2),
  );
  return frame(base, 0.16, 1.18, 1.1);
}

type Angle = [yaw: number, pitch: number];
/** Where the sticker sits depends on where the box opens. */
function sticker(d: PhoneDesign): { at: Vector3; from: Angle } {
  const { w, h, d: deep, style } = boxSize(d);
  const places: Record<BoxStyle, { at: [number, number, number]; from: Angle }> = {
    lid: { at: [w / 2, 0, deep * 0.1], from: [1.16, 0.12] },
    sleeve: { at: [0, h / 2, deep / 2], from: [0.3, 0.75] },
    drawer: { at: [1.5, -h / 2, deep / 2], from: [0.3, -0.7] },
    magnetic: { at: [w / 2, h * 0.08, deep / 2], from: [0.86, 0.14] },
    tube: { at: [0, h / 2 - 3, w / 2], from: [0.24, 0.1] },
    slim: { at: [w * 0.27, h * 0.3, deep / 2], from: [0.36, 0.14] },
  };
  const { at, from } = places[style];
  return { at: new Vector3(...at), from };
}

const around = (at: Vector3, width: number, height: number) =>
  new Box3().setFromCenterAndSize(at, new Vector3(width, height, 0.1));

/** The whole box, turned so that its seal faces the camera. */
export function sealAngle(d: PhoneDesign): Pick<View, 'yaw' | 'pitch'> {
  const [yaw, pitch] = d.box.seal === 'sticker' ? sticker(d).from : [0.4, 0.18];
  return { yaw, pitch };
}

/** The seal itself, close up. */
export function onSeal(d: PhoneDesign, seal: BoxDesign['seal']): View {
  const { w, h, d: deep } = boxSize(d);
  if (seal === 'sticker' || seal === 'none') {
    const { at, from } = sticker(d);
    return frame(around(at, 6, 4.5), ...from, 1);
  }
  const at =
    seal === 'band' ? new Vector3(0, -h * 0.17, deep / 2) : new Vector3(0, h * 0.2, deep / 2);
  return frame(around(at, w * 1.1, w * 0.8), 0.46, 0.16, 1);
}

/** The logo in the middle of the lid, where light runs across foil and gloss. */
export function onLogo(d: PhoneDesign): View {
  const { w, h, d: deep } = boxSize(d);
  return frame(around(new Vector3(0, h * 0.04, deep / 2), w * 0.8, w * 0.6), -SLANT, 0.12, 1);
}
const SLANT = 0.56;
/** Across from the camera, so that whatever shines on the lid throws the light back at it. */
export const overLogo = () => new Vector3(Math.sin(SLANT) * 24, 1.5, Math.cos(SLANT) * 24);

/** With the lid off: the edge of the tray by the finger notch, where the ribbon comes out. */
export function trayEdge(d: PhoneDesign): View {
  const { w, h, d: deep } = boxSize(d);
  const at = new Vector3(w * 0.4, deep - h / 2, h * 0.1);
  const part = new Box3().setFromCenterAndSize(at, new Vector3(4.4, 0.2, 4));
  return frame(part, 0.5, 0.8, 1);
}
/** Low and from the side, to bring out the grain of the tray. */
export const acrossTray = (d: PhoneDesign) => new Vector3(-15, 4 - boxSize(d).h / 2, -9);
