import type { TroubleId, WayOut } from '../../../business';
import { measure } from '../../kit';
import type { unitsFor } from '../../design/units';
import type { ObjectId } from '../../lab/objects';

/** What is tried on the first phone, one thing for each trouble it could have. */
export const CHECKS: Record<TroubleId, string> = {
  space: 'Every part has a place',
  thickness: 'The back closes',
  heat: 'It stays cool',
  hours: 'It lasts the day',
  signal: 'It finds a network',
  lens: 'The camera sits still',
  light: 'The screen is bright',
  keys: 'The side keys click',
  buttons: 'The buttons click',
  sound: 'It rings clearly',
  weight: 'It is not too heavy',
  frame: 'It does not bend',
};
/** The same, once an answer has put it right. */
export const CURED: Record<TroubleId, string> = {
  space: 'It all fits',
  thickness: 'It closes',
  heat: 'Cool enough',
  hours: 'Long enough',
  signal: 'Signal enough',
  lens: 'It sits still',
  light: 'Bright as promised',
  keys: 'An easy click',
  buttons: 'An easy click',
  sound: 'No more buzz',
  weight: 'Light enough',
  frame: 'Stiff enough',
};
/** After the figure that is too large, or too small. */
export const AMISS: Record<TroubleId, string> = {
  space: 'too much inside',
  thickness: 'too thick',
  heat: 'too warm',
  hours: 'short of a day',
  signal: 'of the signal short',
  lens: 'of play too much',
  light: 'too dim',
  keys: 'too stiff',
  buttons: 'too stiff',
  sound: 'and it buzzes',
  weight: 'too heavy',
  frame: 'too bendy',
};
/** How much is amiss, in the unit of the trouble. */
export function amissText(
  id: TroubleId,
  amiss: number,
  units: ReturnType<typeof unitsFor>,
): string {
  switch (id) {
    case 'space':
      return measure(amiss, 0.1, 'cm³');
    case 'thickness':
    case 'frame':
      return units.thick(amiss);
    case 'heat':
      return measure(amiss, 0.1, 'W');
    case 'hours':
      return measure(amiss, 0.1, 'hours');
    case 'signal':
      return `${measure(amiss)}%`;
    case 'lens':
      return measure(amiss, 0.01, 'mm');
    case 'light':
      return measure(amiss, 1, 'nits');
    case 'keys':
    case 'buttons':
    case 'weight':
      return units.weight(amiss);
    case 'sound':
      return measure(amiss, 1, 'dB');
  }
}
/** What gives way, as a small picture. */
export const GIVES: Record<WayOut['gives'], ObjectId> = {
  battery: 'power',
  body: 'thickness',
  size: 'drawing',
  speed: 'core',
  light: 'display',
  part: 'features',
  weight: 'weight',
  back: 'materials',
  frame: 'materials',
  lens: 'optics',
  radio: 'core',
  speaker: 'features',
  seal: 'features',
  keys: 'features',
  money: 'cash',
};

/** "The body of 12.9 mm" as the end of a sentence. */
export const kept = (what: string) => `Keeps ${what[0]!.toLowerCase()}${what.slice(1)}`;
