import type { BuyerId, PhoneDesign } from '../types';

export type ScoreId = 'speed' | 'screen' | 'camera' | 'battery' | 'build' | 'comfort' | 'extras';

export interface Reason {
  text: string;
  effect: number;
}
/** 0 to 100. The effects are whole numbers and sum exactly to the value. */
export interface Score {
  value: number;
  reasons: Reason[];
}
/** Something one group of buyers feels more strongly about than the scores do. */
export interface Taste {
  text: string;
  /** Points of Fit, out of 4. */
  effect: number;
}
/** What a part or a feature adds to the work of development. */
export interface Work {
  days: number;
  /** Share of phones that come back because of it, 0 to 1. */
  faults: number;
}
/** The part of the design a problem belongs to, which is also the menu that solves it. */
export type ProblemGroup =
  | 'body'
  | 'frame'
  | 'back'
  | 'display'
  | 'front'
  | 'camera'
  | 'details'
  | 'inside'
  | 'brand'
  | 'box';
export interface Problem {
  /** 'stop': cannot be built. 'warn': buyers will complain. 'tip': could be better. */
  level: 'stop' | 'warn' | 'tip';
  /** Always the same for the same kind of problem; the numbers are in `detail`. */
  title: string;
  detail: string;
  group: ProblemGroup;
  fix?: { label: string; apply(d: PhoneDesign): PhoneDesign };
}
export interface Figures {
  /** `note` says why a price is out of the ordinary this year. */
  cost: { total: number; lines: { label: string; amount: number; note?: string }[] };
  /** Days of development and risk of faults that its features add. */
  work: Work;
  /** Grams. */
  weight: number;
  /** The least thickness in mm that the insides need. */
  thinnest: number;
  /** Cubic centimetres inside the shell. */
  space: { used: number; total: number; lines: { id: string; label: string; volume: number }[] };
  /** Hours of use, and how many days from morning to night that is. */
  battery: { hours: number; days: number };
  /** Share of peak speed kept in a long game, and degrees Celsius at the back. */
  heat: { held: number; skin: number };
  scores: Record<ScoreId, Score>;
  overall: Score;
  /** What each group likes or minds beyond the scores. Often nothing. */
  tastes: Record<BuyerId, Taste[]>;
  problems: Problem[];
}
