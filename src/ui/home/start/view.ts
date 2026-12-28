import type { PhoneDesign } from '../../../design/types';
import { fit, type View } from '../../../three/studio';

/** Small phones look small and large ones large, but none is lost in the room. */
export const standingView = ({ body }: PhoneDesign, back = false): View => ({
  yaw: back ? Math.PI - 0.42 : -0.5,
  pitch: 0.1,
  distance: fit(0, 5.6 + body.height * 0.072),
  aspect: 0.6,
  x: 0,
  y: 0,
});
