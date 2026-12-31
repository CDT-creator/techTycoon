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
 * | Prototype      | `prototypeOf(job)`: the trouble and three ways out           | `answerPrototype`            |
 * | Test lab       | `labSheetOf(job)`: figures, bugs, when is it ready?          | `answerLab`                  |
 * | Factory sample | `sampleOf(job)`: the fault and three answers                 | `answerSample`               |
 * | Price          | `groupCards(job)`, `answersFor(job)`, then its result(price) | `aimAt`, `setPrice`, …       |
 * | Asking buyers  | `askingOf(job)`: the forecast without and with their answer  | `askMarket`                  |
 * | Launch plan    | `planOf(job)`, then `orderAt(plan, units, campaign)`         | `order`                      |
 * | Launch day     | `bestOf`, `piecesFor`: what the papers write, `firstWeekOf`  | `seen`                       |
 * | Product        | `pageOf`, `weeksOf`, `prospectOf`, `reorderPlan`, `lessonsOf` | `reorder`, `clearStock`      |
 * | News           | `newsOf(year)`; `arrivalOf(key, year)` with `headlineOf(key)`  | `seen`                       |
 * | Hold it        | `trialsLeft(project)`, `suspicions(job)`, `onTheRig`          | `tryOut`, `runRig`           |
 * | The box        | `claimCards(design, business)`: up to three lines and proofs | `edit` its `box.claims`      |
 * | A doubt        | `doubtSheet(business, design)`: who says what, three answers | `answerDoubt`, then `seen`   |
 * | New this year  | `newSoFar(shelvesToday(business))`, `cardsSoFar`              |                              |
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
  shelvesIn,
  shelvesToday,
  shopsOn,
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
export { type Monthly, monthlyOf } from './crew';
export { newShare, type Reach, reachOf, shareOf, whyLoud } from './market';
export { addSums, creditOf, INTEREST, owed, promised, spendable, totalOf } from './money';
export {
  type Arrival,
  type ArrivalKind,
  arrivalOf,
  type Bill,
  type Card,
  cardsSoFar,
  type Headline,
  headlineOf,
  newsOf,
  newSoFar,
  type YearNews,
} from './news';
export { opened } from './open';
export { packed } from './pack';
export { askingOf, type Outlook, outlookOf, wordKnown } from './outlook';
export {
  type CampaignCard,
  campaigns,
  largestOrder,
  LEAST_ORDER,
  type OrderAnswer,
  orderAt,
  type OrderEnd,
  orderStep,
  type Plan,
  planOf,
  suitingOrder,
} from './plan';
export { MOST as MOST_POINTS, printed, printedParts } from './points';
export {
  answersFor,
  type GroupCard,
  groupCards,
  LIKELY,
  type PriceAnswer,
  priceDial,
  priceNow,
  spentSoFar,
  unitCostOf,
} from './price/answers';
export { temperOf } from './price/temper';
export { aislePrice, type Fair, fairFor, groupPrice } from './price/fair';
export { type Neighbour, neighboursFor, type OnSale, rivalsOnSale } from './price/rivals';
export { repairBusiness } from './repair';
export { type Review, reviewOf } from './review';
export { HEARD, heardOf, type Newcomer } from './rivalry';
export type { SeenBefore } from './seenBefore';
export { type Ahead, aheadOf, type SaleWeek, type Tied, tiedIn, weeksOf } from './sale/ahead';
export { type ReorderAnswer, type ReorderPlan, reorderPlan } from './sale/again';
export { type FirstWeek, firstWeekOf } from './sale/firstWeek';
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
export { eachOf, soldBy, STORAGE, weeksFor } from './sale/week';
export {
  type Answer,
  drawnToday,
  freedomOf,
  isConcept,
  mayBringUp,
  mayDevelop,
  mayScrap,
  modernised,
  productOf,
  type Standing,
  standingOf,
  waitsFor,
  whyFrozen,
} from './standing';
export { type Best, bestOf, type Shown } from './words/best';
export type { Paper, PaperId } from './words/papers';
export { type Piece, piecesFor } from './words/reviews';
export { meaningOf, stockLine, titleOf } from './words/total';
export type { BudgetId } from '../design/engineering/budgets';
export {
  type Limit,
  allProved,
  bendLimit,
  breakOne,
  type ClaimCard,
  claimCards,
  claimDial,
  claimFigure,
  claimLine,
  type ClaimResult,
  claimResult,
  climateLimits,
  doubtOf,
  type DoubtSheet,
  doubtSheet,
  EACH_ROUND,
  fallLimit,
  firstValue,
  type Found,
  gainOf,
  gainOfOne,
  knownOf,
  kinds as claimKinds,
  mayClaim,
  mayTry,
  MOST_CLAIMS,
  MOST_FINDS,
  HAND as HAND_TRIALS,
  onRig,
  onTheRig,
  prototypePrice,
  type Repeat,
  repeatOf,
  type ReplyCard,
  RIG as RIG_TRIALS,
  rigOpen,
  type RigResult,
  type RigRun,
  type RigSetting,
  type Side,
  type Suspicion,
  trialFor,
  SIDES_DOWN,
  suspicions,
  toolFor,
  trialsLeft,
  trialsOf,
  waterLimit,
  type WeakPlace,
  wearLimit,
} from './trials';
export { called } from './words';
export type * from './trials/types';
export type * from './types';
export { type Cure, cureFor } from './verdict/cures';
export type { PartVerdict, Verdict } from './verdict';
export { type Beginning, beginningOf, waitsUntil } from './work/begin';
export { factoryRisk, type FactoryRisk, faultName } from './work/faults';
export { type LabChoice, type LabSheet, labSheetOf, type Measured } from './work/lab';
export { type Prototype, prototypeOf, type WayOut } from './work/prototype';
export { type TroubleId, troubleOf } from './work/troubles';
export { type Sample, type SampleAnswer, sampleOf } from './work/sample';
export { moved } from './work/schedule';
