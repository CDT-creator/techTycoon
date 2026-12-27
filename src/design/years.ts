/** The years of the catalogue. A design outside them uses the nearest end. */
export const FIRST_YEAR = 2007;
export const LAST_YEAR = 2026;
export const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
