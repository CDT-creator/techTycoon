import { useState } from 'react';

export interface Choice<Id extends string = string> {
  /** The one the player has tapped. */
  picked: Id | null;
  /** The one a finger rests on, or else the one that was tapped: what the phone and the figures show. */
  shown: Id | null;
  pick(id: Id): void;
  rest(id: Id | null): void;
}

/** One question with a few answers: resting on one shows it, a tap keeps it. Neither decides anything. */
export function useChoice<Id extends string>(first: Id | null = null): Choice<Id> {
  const [picked, pick] = useState(first);
  const [rested, rest] = useState<Id | null>(null);
  return { picked, shown: rested ?? picked, pick, rest };
}
