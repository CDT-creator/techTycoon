import type { ScoreId } from './engineering';
import type { BuyerId } from './types';

/** A group of people who buy phones: a face, a wish and what they care about. */
export interface Buyer {
  id: BuyerId;
  name: string;
  /** Somebody from the group, "Tom, 41". */
  face: string;
  wish: string;
  /** How much each score counts. They add up to 1. */
  weights: Record<ScoreId, number>;
}
export interface Market {
  /** Buyers in the home region in 16 weeks. */
  people: number;
  /** Share of all buyers, 0 to 1. */
  share: number;
  /** What they usually pay, in dollars. */
  price: [low: number, high: number];
}
export interface FitLine {
  score: ScoreId;
  ours: number;
  wanted: number;
  weight: number;
  /** Points of Fit won or lost. */
  effect: number;
}
export interface Fit {
  /** 0 to 4, with one decimal. */
  value: number;
  lines: FitLine[];
}

export const buyers: Buyer[] = [];
export const buyerBy = (id: BuyerId) => buyers.find((b) => b.id === id)!;
export declare function wishesOf(id: BuyerId, year: number): Record<ScoreId, number>;
export declare function marketOf(id: BuyerId, year: number): Market;
export declare function fitOf(scores: Record<ScoreId, number>, id: BuyerId, year: number): Fit;
