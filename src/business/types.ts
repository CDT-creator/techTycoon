import type { Day } from '../design/days';
import type { StationId } from '../design/stations';
import type { BuyerId, PhoneDesign } from '../design/types';
import type { TroubleId } from './work/troubles/kinds';
import type { Hurt, Mistrust, OnTheBox, Trials } from './trials/types';

/** Money is always whole cents. Only a price in the shop is written in dollars. */
export type Cents = number;

/** What a payment was for. Every one has a label, and the labels add up to the change in cash. */
export type PaymentKind =
  | 'opening'
  | 'sales'
  | 'clearance'
  | 'production'
  | 'reorder'
  | 'tooling'
  | 'test'
  | 'market'
  | 'campaign'
  | 'cure'
  | 'fix'
  | 'rig'
  | 'sorry'
  | 'storage'
  | 'returns'
  | 'repairs'
  | 'pay'
  | 'interest';
/** Payments added up by what they were for. Money out is below zero. */
export type Sums = Partial<Record<PaymentKind, Cents>>;

export interface Payment {
  /** Days since the company opened. */
  day: number;
  kind: PaymentKind;
  amount: Cents;
  /** The phone it was for. Pay, rent and interest are for none. */
  design?: string;
}
/** One month, or one year for what is long past. */
export interface Period {
  year: number;
  /** 1 to 12. A whole year has none. */
  month?: number;
  sums: Sums;
}
export interface Money {
  cash: Cents;
  /** The last payments one by one, newest first. */
  latest: Payment[];
  /** Everything since the opening, oldest first: old years whole, the last twelve months one by one. */
  periods: Period[];
}

/** The questions on the way from a signed sheet to the shops, in this order. */
export type StopId = 'prototype' | 'lab' | 'sample' | 'price' | 'plan';
/** Everything that stands on the calendar of a project. */
export type Milestone = StopId | 'campaign' | 'launch';

export type CampaignId = 'none' | 'small' | 'medium' | 'large';

/** A guess that says how sure it is. */
export interface Range {
  low: number;
  middle: number;
  high: number;
}

/** Bugs by id. Their words are in `bugs/`. */
export interface BugPile {
  /** Found by the lab and not mended yet. */
  open: string[];
  /** Still to be found, by the lab or by a buyer. The player only sees a range. */
  hidden: string[];
  /** How many have been mended so far. */
  mended: number;
  /** What the lab can say about the number of hidden ones. The truth always lies in it. */
  guess: Range;
}

export interface FactoryFault {
  id: string;
  /** `open` until the player has answered. `clean` when the first phones came out well. */
  answer: 'open' | 'fixed' | 'shipped' | 'changed' | 'clean';
}

/** What was ordered, and what it was hoped to bring. */
export interface Order {
  day: number;
  units: number;
  unitCost: Cents;
  campaign: CampaignId;
  campaignCost: Cents;
  /** People who will see it, settled with the campaign, and how many would have without it. */
  reach: number;
  quiet: number;
  /** The fans the company had then. */
  fans: number;
  /** The forecast in phones and in points of score, as they stood when the order was signed. */
  phones: Range;
  score: Range;
}

/** A phone in development. There is one bench, so there is one project at a time. */
export interface Project {
  /** Id of the design. The design itself stays where all designs are. */
  design: string;
  /** The year it is drawn for and judged by, even when its launch falls after New Year. */
  year: number;
  /** The day it began. Days are counted from the opening of the company. */
  began: number;
  /** The day of each milestone. Extra work moves the later ones. */
  stops: Record<Milestone, number>;
  /** The launch day that was planned when it began. Being late costs buyers, being early wins some. */
  promised: number;
  /** The stop whose question waits for an answer. Until then no day passes. */
  waits: StopId | null;
  /** What was wrong with its prototype, once that has been answered. Nothing where it passed. */
  trouble?: TroubleId;
  /** Rounds in the test lab, 0 to 3. */
  rounds: number;
  rushed: boolean;
  bugs: BugPile;
  fault: FactoryFault | null;
  /** The group that was asked what it thinks. The answer is worth nothing with another group. */
  asked: BuyerId | null;
  /** The price that was set, in dollars, for one group. Without one it follows the fair price. */
  price: { group: BuyerId; dollars: number } | null;
  order: Order | null;
  /** What the player tried with their own hands. A phone nobody tried has none. */
  trials?: Trials;
  /** Payments for it so far. They go along to the product's own page. */
  sums: Sums;
}

/** The four parts of the score: up to 4, 3, 2 and 1. Their sum is the score. */
export interface ScoreParts {
  fit: number;
  value: number;
  reliability: number;
  design: number;
}

/**
 * What every week of sales is worked out from. Nothing in it changes after launch day, but for what
 * a claim on the box does that did not hold.
 */
export interface Deal {
  /** Dollars. */
  price: number;
  unitCost: Cents;
  /** What the reviewers gave, 0 to 10. */
  score: number;
  reliability: number;
  /**
   * Share of phones that come back because of the features in them, beside the middle phone of the
   * year. Below zero for a plainer one.
   */
  wear: number;
  /** Phones the buyers would take in the first sixteen weeks. */
  demand: number;
  /** Share of each week's buyers that the new phones of rivals leave. None where they take nobody. */
  pace?: number[];
  /** What a claim did to the sale once somebody had said that it was not true. */
  hurt?: Hurt;
}
/** How a sale stands. */
export interface Tally {
  /** Phones sold in each week so far. */
  weeks: number[];
  stock: number;
  /** Buyers who came while there was nothing left to sell. */
  missed: number;
  returned: number;
  repaired: number;
  /** Fans won, or lost when it is below zero. */
  fans: number;
}

export interface Reorder {
  units: number;
  arrives: number;
}

/** A phone that is on sale or has been. The design can no longer change. */
export interface Product extends Deal {
  design: string;
  /**
   * The year it was drawn for, and the day of it on which it came out: its rivals and its firsts
   * are judged by that day. Phones sold before the game had days have none.
   */
  year: number;
  day?: Day;
  /** Days since the opening of the company. */
  launched: number;
  group: BuyerId;
  fair: number;
  parts: ScoreParts;
  /** How much better or worse than the reviewers its buyers rate it. */
  word: number;
  /** What its buyers would have paid, where that was not the fair price. */
  worth?: number;
  rounds: number;
  /** Bugs that were left in it, by id. */
  bugs: string[];
  /** A factory fault that was shipped, by id. */
  fault: string | null;
  asked: boolean;
  /** What its box claimed. A box without claims has none. */
  claims?: OnTheBox;
  /** How closely the reviewers looked, because of the box of an earlier phone. */
  mistrust?: number;
  order: Order;
  tally: Tally;
  made: number;
  /** A second order that is on its way. */
  coming: Reorder | null;
  /** The ones that have come, oldest first. Most phones have none. */
  came?: Reorder[];
  /** The day the last one was sold or cleared. Null while it is on sale. */
  closed: number | null;
  cleared: number;
  sums: Sums;
}

/** Something the player has to see before the clock runs on. */
export type Showing =
  | { kind: 'launch'; design: string }
  | { kind: 'closed'; design: string }
  /** Somebody says that a claim on its box is not true, and waits for an answer. */
  | { kind: 'claim'; design: string }
  | { kind: 'year'; year: number }
  /** A real first: the part by its key, "lenses/peri8". `arrivalOf` and `headlineOf` tell the rest. */
  | { kind: 'first'; part: string };

export type Speed = 1 | 2 | 4;

/** A company with a calendar. This is all that is saved of it. */
export interface Business {
  /** It opened on 1 January of this year. */
  opened: number;
  /** Days since then. */
  day: number;
  /** What is drawn by lot follows from this, so going back in time changes nothing. */
  seed: number;
  speed: Speed;
  money: Money;
  fans: number;
  /** What the reviewers gave the last phone. It decides how much room shops give the next. */
  lastScore: number | null;
  project: Project | null;
  /** Everything it has put on sale, oldest first. */
  products: Product[];
  /** The first one is on the screen, and the clock stands still for it. */
  showing: Showing[];
  /** What was wrong with the last prototype, so that the next one is not wrong in the same way. */
  trouble?: TroubleId;
  /** Shops and reviewers look twice, since a box of this company promised too much. */
  mistrust?: Mistrust;
}

/** Where something can be put right. */
export type Place =
  | { at: 'lab'; bench: StationId; page?: string }
  | { at: 'price' | 'box' | 'tests' | 'factory' | 'order' };

/** What a line of the Design part is about, for a reviewer with words of his own. */
export type Topic =
  | 'colour'
  | 'twoColours'
  | 'pattern'
  | 'back'
  | 'slim'
  | 'bulky'
  | 'lid'
  | 'opening'
  | 'contents'
  | 'new'
  | 'hours'
  | 'thinnest'
  | 'pictures'
  | 'screen'
  | 'quick';

/** One line of a sum, in words. */
export interface Line {
  text: string;
  effect: number;
  place?: Place;
  about?: Topic;
}

/** A project with the design it is about: what every question before the launch needs. */
export interface Job {
  business: Business;
  project: Project;
  design: PhoneDesign;
  /** Every phone of the company, for those it sold before. */
  designs: readonly PhoneDesign[];
}

/** What a day brought, for the garage to show. Those marked `stops` hold the clock. */
export type Happening = { stops: boolean } & (
  | { kind: 'stop'; stop: StopId; design: string }
  | { kind: 'launch' | 'soldOut' | 'closed' | 'claim'; design: string }
  | { kind: 'week'; design: string; week: number; sold: number; stock: number }
  | { kind: 'arrived'; design: string; units: number }
  | { kind: 'month'; year: number; month: number; paid: Cents }
  | { kind: 'year'; year: number }
  /** A real first has come into the shops. The clock waits until its page has been looked at. */
  | { kind: 'first'; part: string }
  /** Smaller things of the last few days, by their keys: one card for the list. */
  | { kind: 'arrivals'; parts: string[] }
  /** The last part of a concept has come, so it can be built now. */
  | { kind: 'ready'; design: string }
  /** Cash has gone below zero, so the bank steps in. */
  | { kind: 'bank'; owed: Cents }
  /** The bank gives no more, and nothing on sale could bring money in. */
  | { kind: 'stuck' }
);
