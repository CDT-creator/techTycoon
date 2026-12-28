/**
 * What the player decides about the company, as actions of the store. The rules are in
 * `src/business`. Here a decision is written down: the company, the phone where it changed, a line
 * in the diary, and a copy of the game where one has to be there.
 */
import type { LabChoice } from '../business/work/lab';
import type { WayOut } from '../business/work/prototype';
import type { SampleAnswer } from '../business/work/sample';
import type { CampaignId, Happening, Speed } from '../business/types';
import type { BuyerId } from '../design/types';

/**
 * Those that return a boolean say whether it was done. When it was not, nothing has changed, and
 * the function that made the choice possible (`mayDevelop`, `orderAt`, `mayReorder`) has the reason.
 * None of them can be undone: undo never reaches back across a decision.
 */
export interface Decisions {
  /** Whether days pass. It is never saved, so a game that is opened stands still. */
  running: boolean;

  /** Opens the company on 1 January of a year. Once only. */
  openBusiness(year: number): boolean;
  setRunning(running: boolean): void;
  setSpeed(speed: Speed): void;
  /**
   * Lets one day pass and says what it brought. Nothing passes while something waits for the
   * player. Stop the clock when one of the happenings `stops`, and show what `waitingFor` names.
   */
  tick(): Happening[];
  /** The launch, the closing page or the news of the year has been looked at. */
  seen(): void;

  /** Brings an older design up to this year. When more than its price changed it wants a new signature. */
  bringUp(id: string): boolean;
  /** Puts a signed phone on the bench. */
  develop(id: string): boolean;
  /** Gives up the phone on the bench. What was spent is spent. */
  shelve(): boolean;
  answerPrototype(id: WayOut['id'] | 'ok'): boolean;
  answerLab(id: LabChoice['id']): boolean;
  answerSample(id: SampleAnswer['id'] | 'ok'): boolean;
  /** Who it is for, and for how much. Open from the price stop until the order. */
  aimAt(group: BuyerId): boolean;
  setPrice(dollars: number): boolean;
  askMarket(): boolean;
  /** Done with the price for now. */
  settlePrice(): boolean;
  /** Signs the stock order, with its campaign. A copy of the game is kept first. */
  order(units: number, campaign: CampaignId): boolean;

  /** A second order for a phone on sale. */
  reorder(id: string, units: number): boolean;
  /** Ends a sale and sells off what is left. */
  clearStock(id: string): boolean;
}
