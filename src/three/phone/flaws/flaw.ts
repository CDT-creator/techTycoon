import { type Object3D, Vector3 } from 'three';
import type { PhoneDesign } from '../../../design/types';
import { aim, type View } from '../../view';
import type { BodyShape } from '../shape';

/**
 * A fault from the factory, as it looks on the phone. Everything is in millimetres. It is drawn a little larger than
 * a careful eye would find it, or it could not be seen on a phone at arm's length.
 */
export interface Flaw {
  /** Lie on the front, with +X to the right as seen from the front. */
  front?(): Object3D[];
  /** Lie on the back, with +X to the right as seen from behind, and +Z out of it. */
  back?(): Object3D[];
  /** The glass stands off the frame, turned about an axis through a point that still holds it. */
  glass?: { hinge: Vector3; axis: Vector3; angle: number };
  /** The back stands open by so much along one side. */
  lid?: number;
  /** Which key on the front has stayed down. */
  stuck?: number;
  /** What is wrong with the camera: rings that sit crooked, or a cover that has stopped half way. */
  camera?: 'crooked' | 'half';
  /** The phone in the colours that it has come out in. */
  painted?: PhoneDesign;
  /** How far it lifts the logo that lies on it. */
  raise?: number;
  /** Where to stand to see it, and the point it is about. */
  view: View;
  at: Vector3;
}

export interface Subject {
  design: PhoneDesign;
  shape: BodyShape;
  /** Views from behind stand on the side where the camera is: 1 for the right, as seen from the front. */
  eye: number;
}

const MM = 0.1;
/** From how near a point is looked at: the width and height of the picture, in centimetres. */
export const near = (
  { x, y, z }: Vector3,
  yaw: number,
  pitch: number,
  wide: number,
  tall = wide,
): View => aim(new Vector3(x * MM, y * MM, z * MM), yaw, pitch, wide, tall);

/** The way to stand behind a phone, `turn` radians round towards the side of the eye. */
export const behind = (eye: number, turn: number) => Math.PI + eye * turn;
