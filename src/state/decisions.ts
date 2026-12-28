/**
 * What the player decides about the company, as actions of the store. The rules are in
 * `src/business`. Here a decision is written down: the company, the phone where it changed, a line
 * in the diary, and a copy of the game where one has to be there.
 */
import type { LabChoice } from '../business/work/lab';
import type { WayOut } from '../business/work/prototype';
import type { SampleAnswer } from '../business/work/sample';
import type { Found } from '../business/trials/own';
import type { RigResult, RigSetting } from '../business/trials/rig';
import type { ClaimKind, Reply, TrialId } from '../business/trials/types';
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

  /**
   * Brings a design up to today: one of another year, or one begun before something new came
   * (`mayBringUp`). When more than its price changed it wants a new signature.
   */
  bringUp(id: string): boolean;
  /** Puts a signed phone on the bench. */
  develop(id: string): boolean;
  /** Gives up the phone on the bench. What was spent is spent. */
  shelve(): boolean;
  answerPrototype(id: WayOut['id'] | 'ok'): boolean;
  answerLab(id: LabChoice['id']): boolean;
  answerSample(id: SampleAnswer['id'] | 'ok'): boolean;

  /**
   * One of the four tests of one's own in this round of the lab, once it has been done. Null when none
   * is left or this side was tried already. What it finds is mended before the launch.
   */
  tryOut(id: TrialId): Found | null;
  /** Pays for a prototype and breaks it, or tries to. Null when there is no money for one. */
  breakPrototype(setting: RigSetting): RigResult | null;
  /** Something was seen in the hand that bears on a claim, such as how bright the screen is. */
  sawIt(kind: ClaimKind, value: number): void;
  /** What the maker says to somebody who doubts a line on the box. Then `seen` lets the clock go on. */
  answerDoubt(id: string, reply: Reply): boolean;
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
