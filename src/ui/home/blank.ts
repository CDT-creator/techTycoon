import { template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';

export { FIRST_YEAR, LAST_YEAR, YEARS } from '../../design/years';

/**
 * An ordinary phone of a year, neither cheap nor dear, with everything about it waiting to be
 * changed. Worked out once for each year, so copy it before keeping it as a phone.
 */
export const blankPhone = (year: number): PhoneDesign => template(year, 'middle');
