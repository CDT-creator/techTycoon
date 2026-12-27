/** The years of the catalogue. A design outside them uses the nearest end. */
export const FIRST_YEAR = 2007;
export const LAST_YEAR = 2026;
export const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** The date on every lock screen: 2 April, when the first phone went on sale, in its own year. */
export const launchDay = (year: number) =>
  `${WEEKDAYS[new Date(Date.UTC(year, 3, 2)).getUTCDay()]!} 2 April`;
