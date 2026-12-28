/**
 * What is new in the shops. Three kinds of news, from the least to the greatest:
 *
 * - `Card`: smaller things, those of a few days together, two a month at most. Quiet.
 * - `Headline`: a real first, three a year at most. It stops the clock with a page of its own.
 * - `YearNews`: on 1 January, what buyers now expect and what parts now cost.
 */
export { type Arrival, arrivalOf, arrivalsIn, newSoFar } from './arrivals';
export { type Card, cardsIn, cardsSoFar, newsOn } from './cards';
export { type Headline, headlineKeys, headlineOf } from './headlines';
export type { ArrivalKind } from './kinds';
export {
  type Bill,
  billOf,
  type Mood,
  moodsOf,
  newsOf,
  type Shift,
  shiftsOf,
  type YearNews,
} from './year';
