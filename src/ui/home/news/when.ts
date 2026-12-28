import { type Arrival, dateOn, type GameDate } from '../../../business';

/** The day something came into the shops, on the calendar. */
export const dateOf = ({ year, on }: Pick<Arrival, 'year' | 'on'>): GameDate =>
  dateOn(year, (Date.parse(`${year}-${on}`) - Date.UTC(year, 0, 1)) / 86_400_000);
