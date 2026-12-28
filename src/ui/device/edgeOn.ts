import { Vector3 } from 'three';
import type { PhoneDesign } from '../../design/types';
import { EDGE_ON } from '../../three/phone/views';
import { aim } from '../../three/studio';

/** The whole phone from the side, with only a sliver of the screen. */
export const edgeOn = ({ body }: PhoneDesign) =>
  aim(new Vector3(), EDGE_ON, 0.06, body.width / 20, (body.height / 10) * 1.09);
