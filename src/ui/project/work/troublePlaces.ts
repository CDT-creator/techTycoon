import type { Vector3 } from 'three';
import type { TroubleId } from '../../../business';
import { frontLayout } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { keysShown } from '../../../three/phone/keys';
import type { Focus, PhoneModel } from '../../../three/phone/model';

/** From where each trouble is seen. What does not fit keeps the back from closing. */
export const SEEN: Record<TroubleId, Focus> = {
  space: 'lid',
  thickness: 'lid',
  heat: 'chip',
  hours: 'battery',
  signal: 'radio',
  lens: 'lenses',
  light: 'screen',
  keys: 'keys',
  buttons: 'front',
  sound: 'front',
  weight: 'whole',
  frame: 'profile',
};

type Part = Parameters<PhoneModel['placeOf']>[0];
const PARTS: Record<Exclude<TroubleId, 'buttons' | 'keys'>, Part> = {
  space: 'lid',
  thickness: 'lid',
  heat: { bench: 'core', page: 'chip' },
  hours: { bench: 'power', page: 'battery' },
  signal: { bench: 'core', page: 'radio' },
  lens: { bench: 'optics', page: 'lenses' },
  light: { bench: 'display', page: 'light' },
  sound: { bench: 'features', page: 'sound' },
  weight: { bench: 'drawing', page: 'size' },
  frame: { bench: 'materials', page: 'frame' },
};

/** Where the label of a trouble points at on the phone. */
export function pointOf(id: TroubleId, model: PhoneModel, design: PhoneDesign): Vector3 {
  if (id === 'keys') return keyPoint(model, design);
  if (id !== 'buttons') return model.markedPlace() ?? model.placeOf(PARTS[id]);
  // The buttons have no page of their own. They lie as deep as the screen, and so far below its middle.
  const middle = model.placeOf({ bench: 'display', page: 'panel' }).clone();
  const { screen, keys } = frontLayout(design);
  const key = keys[0];
  if (!key) return middle;
  middle.y += (key.y - (screen.y + screen.height * 0.05)) / 10;
  middle.x += (key.x - screen.x) / 10;
  return middle;
}

/** The first key on the side that the phone is seen from. */
function keyPoint(model: PhoneModel, design: PhoneDesign): Vector3 {
  const edge = model.placeOf({ bench: 'materials', page: 'frame' }).clone();
  const { side, keys } = keysShown(design);
  edge.x = (side === 'left' ? -1 : 1) * Math.abs(edge.x);
  if (keys[0]) edge.y = keys[0].at / 10;
  return edge;
}
