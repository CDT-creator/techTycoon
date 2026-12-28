import type { Day } from '../../design/days';
import { template } from '../../design/templates';
import type { PhoneDesign } from '../../design/types';

export { FIRST_YEAR, LAST_YEAR, YEARS } from '../../design/years';

/**
 * An ordinary phone of a year or a day in it, neither cheap nor dear, with everything about it
 * waiting to be changed. Worked out once, so copy it before keeping it as a phone.
 */
export const blankPhone = (year: number, day?: Day): PhoneDesign => template(year, 'middle', day);
