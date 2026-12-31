import { type Arriving, FIRST_DAY, LAST_DAY, type Shelves } from '../design/days';
import { LAST_YEAR } from '../design/years';
import type { Business } from './types';

const DAY = 86_400_000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// prettier-ignore
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A day on the real calendar. */
export interface GameDate {
  year: number;
  /** 1 to 12. */
  month: number;
  day: number;
  /** "Monday". */
  weekday: string;
}

type Clock = Pick<Business, 'opened' | 'day'>;

/** The date so many days after the opening on 1 January. Day 0 is the opening itself. */
export function dateOn(opened: number, day: number): GameDate {
  const at = new Date(Date.UTC(opened, 0, 1) + day * DAY);
  return {
    year: at.getUTCFullYear(),
    month: at.getUTCMonth() + 1,
    day: at.getUTCDate(),
    weekday: WEEKDAYS[at.getUTCDay()]!,
  };
}
/** The same the other way round: how many days after the opening something arrives. */
export const dayOf = (opened: number, { year, on = FIRST_DAY }: Arriving) =>
  Math.round((Date.parse(`${year}-${on}`) - Date.UTC(opened, 0, 1)) / DAY);
export const today = ({ opened, day }: Clock) => dateOn(opened, day);

/** "2 April 2007". */
export const dateText = ({ day, month, year }: GameDate) => `${day} ${monthName(month)} ${year}`;
/** "2 April", for days that lie close by. */
export const shortDate = ({ day, month }: GameDate) => `${day} ${monthName(month)}`;
export const monthName = (month: number) => MONTHS[month - 1]!;

/** Pay and rent are due on the last day of a month. */
export const isMonthEnd = (opened: number, day: number) => dateOn(opened, day + 1).day === 1;
export const isNewYear = (opened: number, day: number) => {
  const { day: date, month } = dateOn(opened, day);
  return date === 1 && month === 1;
};

/**
 * The year whose parts, buyers, prices and rivals count today. The catalogue ends in `LAST_YEAR`,
 * and a company that lives on after it works with what there was.
 */
export const yearToday = (clock: Clock) => Math.min(LAST_YEAR, today(clock).year);

const two = (n: number) => String(n).padStart(2, '0');
/** What lies in the shops today. After the last year of the catalogue that is everything there ever was. */
export function shelvesToday(clock: Clock): Shelves {
  const { year, month, day } = today(clock);
  return year > LAST_YEAR
    ? { year: LAST_YEAR, day: LAST_DAY }
    : { year, day: `${two(month)}-${two(day)}` };
}
/** What a new phone of a year is drawn from: today's shelves in this year, a whole year in any other. */
export const shelvesIn = (year: number, clock: Clock | null | undefined): Shelves =>
  clock && year === yearToday(clock) ? shelvesToday(clock) : { year };

/**
 * The shops of a day, as the reviewers of a year see them. A phone belongs to the year it was drawn
 * for, so one that comes out after New Year is still judged beside the phones of the old one.
 */
export function shopsOn(year: number, clock: Clock): Shelves {
  const shops = shelvesToday(clock);
  return shops.year === year ? shops : { year, day: LAST_DAY };
}

/** "Tomorrow", "in 9 days", "in 6 weeks". */
export function within(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return days < 21 ? `in ${days} days` : `in ${Math.round(days / 7)} weeks`;
}
