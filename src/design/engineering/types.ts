import type { PhoneDesign } from '../types';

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
  cost: { total: number; lines: { label: string; amount: number }[] };
  /** Grams. */
  weight: number;
  /** The least thickness in mm that the insides need. */
  thinnest: number;
  /** Cubic centimetres inside the shell. */
  space: { used: number; total: number; lines: { id: string; label: string; volume: number }[] };
  battery: { hours: number };
  /** Share of peak speed kept in a long game, and degrees Celsius at the back. */
  heat: { held: number; skin: number };
  scores: Record<ScoreId, Score>;
  overall: Score;
  problems: Problem[];
}
