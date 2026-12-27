import { type PerspectiveCamera, Vector3 } from 'three';

/** Where the camera looks. Angles in radians, lengths in centimetres. */
export interface View {
  yaw: number;
  pitch: number;
  distance: number;
  /** Shift of the target to the right of the screen, and up. */
  x: number;
  y: number;
  /** Width over height of the area that has to stay in view. Suits an upright phone unless given. */
  aspect?: number;
}
export const HOME_VIEW: View = { yaw: -0.5, pitch: 0.12, distance: 41, x: 0, y: 0 };

export const FIELD = 24;
/** Height seen at a distance of 1. */
const SEEN = 2 * Math.tan((FIELD / 2) * (Math.PI / 180));
export const UPRIGHT = 0.52;

/** The distance at which a `width` by `height` centimetre area fits, however tall the screen is. */
export const fit = (width: number, height: number) => Math.max(width / UPRIGHT, height) / SEEN;

/** A view from the given angle, with a point of the subject in the middle of a `width` by `height` area. */
export function aim(
  point: Vector3,
  yaw: number,
  pitch: number,
  width: number,
  height: number,
): View {
  const right = point.x * Math.cos(yaw) - point.z * Math.sin(yaw);
  const towards = point.x * Math.sin(yaw) + point.z * Math.cos(yaw);
  return {
    yaw,
    pitch,
    distance: height / SEEN + towards / Math.cos(pitch),
    aspect: width / height,
    x: right,
    y: point.y - towards * Math.tan(pitch),
  };
}

/** Room taken by panels on each side of the picture, in pixels. */
export interface Padding {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
export const NO_PADDING: Padding = { top: 0, bottom: 0, left: 0, right: 0 };

/** Points the camera, keeping the subject centred between the panels. */
export function placeCamera(
  cam: PerspectiveCamera,
  view: View,
  size: { w: number; h: number },
  padding: Padding = NO_PADDING,
) {
  const { w, h } = size;
  const free = Math.max(80, h - padding.top - padding.bottom);
  const across = Math.max(80, w - padding.left - padding.right);
  // Fit by the free height, or by width when that is tighter.
  const d = view.distance * (h / free) * Math.max(1, (free / across) * (view.aspect ?? UPRIGHT));
  const { yaw, pitch, x, y } = view;
  const target = new Vector3(x * Math.cos(yaw), y, -x * Math.sin(yaw));
  cam.position.set(
    target.x + d * Math.sin(yaw) * Math.cos(pitch),
    target.y + d * Math.sin(pitch),
    target.z + d * Math.cos(yaw) * Math.cos(pitch),
  );
  cam.lookAt(target);
  cam.fov = FIELD;
  cam.aspect = w / h;
  // As tight as it can be, so print and seams a hair above the surface never flicker.
  cam.near = Math.max(d * 0.1, d - 45);
  cam.far = d + 90;
  cam.setViewOffset(
    w,
    h,
    (padding.right - padding.left) / 2,
    (padding.bottom - padding.top) / 2,
    w,
    h,
  );
  cam.updateMatrixWorld();
}
