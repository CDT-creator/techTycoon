import type { ReactNode } from 'react';

interface RulerNumberProps {
  /** Its place along the ruler, 0 to 1. */
  at: number;
  /** What stands on the ruler: the thumb, and whatever has a ticket there. */
  under: readonly number[];
  children: ReactNode;
}

/** The share of the ruler that a number takes to the right of its mark, and what a thumb or a ticket covers beside it. */
const WIDE = 0.085;
const COVERS = 0.03;

/** A round number on a ruler. Where something stands on it only its mark is left, so that nothing is cut in half. */
export function RulerNumber({ at, under, children }: RulerNumberProps) {
  const hidden = at + WIDE > 1 || under.some((it) => it > at - COVERS && it < at + WIDE + COVERS);
  return (
    <span
      className="market-ruler-number figure"
      data-under={hidden || undefined}
      style={{ left: `${at * 100}%` }}
    >
      {children}
    </span>
  );
}
