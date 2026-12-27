import { newPhone } from '../../../design/defaults';
import type { PhoneDesign } from '../../../design/types';

/**
 * Only the sections a drawing needs are passed in, so changing the wallpaper never
 * redraws the cameras. The layout wants a whole design; this fills in the rest.
 */
export type Parts<K extends keyof PhoneDesign> = Pick<PhoneDesign, K>;
export const REST = newPhone({ id: 'picture', createdAt: 0, updatedAt: 0 });
export const whole = (parts: Partial<PhoneDesign>): PhoneDesign => ({ ...REST, ...parts });
