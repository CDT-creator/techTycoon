/**
 * The business: a calendar, money, one phone at a time from a signed sheet to the shops, and what
 * became of it. Plain data and pure functions. Nothing here knows of React, the page or 3D, and
 * nothing here changes what it is given.
 *
 * A company is a `Business`. It is saved with the game, small and without a sentence in it: words
 * and figures are worked out from it and from the designs whenever a screen asks.
 *
 *     const { business, designs } = useGame.getState();
 *     const job = jobOf(business, designs);        // the phone on the bench, or null
 *
 * **A screen asks, the player answers, the store decides.** Each stop has one function that says
 * everything there is to show, and one action in the store that takes the answer:
 *
 * | Screen         | Ask                                                         | Answer in the store          |
 * | -------------- | ----------------------------------------------------------- | ---------------------------- |
 * | Garage         | `today`, `progressOf`, `onSale`, `pulseOf`, `mayDevelop`     | `develop`, `tick`, `setSpeed` |
 * | Prototype      | `prototypeOf(job)`: the budget and three ways out            | `answerPrototype`            |
 * | Test lab       | `labSheetOf(job)`: figures, bugs, when is it ready?          | `answerLab`                  |
 * | Factory sample | `sampleOf(job)`: the fault and three answers                 | `answerSample`               |
 * | Price          | `groupCards(job)`, `answersFor(job)`, then its result(price) | `aimAt`, `setPrice`, …       |
 * | Launch plan    | `planOf(job)`, then `orderAt(plan, units, campaign)`         | `order`                      |
 * | Launch day     | `reviewOf(product, design)`                                  | `seen`                       |
 * | Product        | `pageOf`, `prospectOf`, `lessonsOf`                          | `reorder`, `clearStock`      |
 * | News           | `newsOf(year)`                                               | `seen`                       |
 *
 * For a dial, make the function once and call it at every step:
 *
 *     const answer = useMemo(() => answersFor(job), [job]);
 *     const { score, phones, profit } = answer(price);
 *
 * What a choice would do to the phone is a design as well, so resting a finger on it can show it:
 * `way.design` in the prototype, `answer.design` at the factory.
 *
 * Money is in whole cents (`Cents`), a price in the shop in whole dollars, a `Range` has a low, a
 * middle and a high end, and what really happens always lies between them. Lengths and weights in
 * sentences are metric; pass them through `imperial` for a player who reads inches.
 */
export { type Progress, progressOf, type Pulse, pulseOf, onSale } from './agenda';
export { advance, type Day, isStuck, seen, type Waiting, waitingFor } from './advance';
export { type Bug, bugsIn } from './bugs';
export {
  dateOn,
  dateText,
  type GameDate,
  monthName,
  shortDate,
  today,
  within as inDays,
  yearToday,
} from './calendar';
export {
  aimAt,
  answerLab,
  answerPrototype,
  answerSample,
  askMarket,
  clear,
  type Decided,
  develop,
  jobOf,
  LEAST_REORDER,
  mayReorder,
  order,
  reorder,
  REORDER_DAYS,
  setPrice,
  settlePrice,
  shelve,
} from './decide';
export { levelIn, priceOf } from './level';
export { newShare, type Reach, reachOf, shareOf } from './market';
export { creditOf, INTEREST, owed, spendable, totalOf } from './money';
export { arrivalsOf, KIND_NAME, moodsOf, newsOf, shiftsOf, type YearNews } from './news';
export { opened } from './open';
export { packed } from './pack';
export { type Outlook, outlookOf } from './outlook';
export {
  type CampaignCard,
  campaigns,
  largestOrder,
  LEAST_ORDER,
  type OrderAnswer,
  orderAt,
  orderStep,
  type Plan,
  planOf,
  suitingOrder,
} from './plan';
export { MOST as MOST_POINTS } from './points';
export {
  answersFor,
  type GroupCard,
  groupCards,
  type PriceAnswer,
  priceDial,
  priceNow,
  spentSoFar,
  unitCostOf,
} from './price/answers';
export { aislePrice, type Fair, fairFor, groupPrice } from './price/fair';
export { type Neighbour, neighboursFor, type OnSale, rivalsOnSale } from './price/rivals';
export { repairBusiness } from './repair';
export { type Review, reviewOf } from './review';
export { type Lesson, lessonsOf } from './sale/lessons';
export {
  type CampaignResult,
  campaignResult,
  type PageLine,
  pageOf,
  paymentName,
  type Prospect,
  prospectOf,
} from './sale/page';
export { eachOf, soldBy, weeksFor } from './sale/week';
export {
  type Answer,
  freedomOf,
  mayDevelop,
  mayScrap,
  modernised,
  productOf,
  type Standing,
  standingOf,
  whyFrozen,
} from './standing';
export type * from './types';
export { type Cure, cureFor } from './verdict/cures';
export type { PartVerdict, Verdict } from './verdict';
export { factoryRisk, type FactoryRisk } from './work/faults';
export { type LabChoice, type LabSheet, labSheetOf, type Measured } from './work/lab';
export { type Prototype, prototypeOf, type WayOut } from './work/prototype';
export { type Sample, type SampleAnswer, sampleOf } from './work/sample';
