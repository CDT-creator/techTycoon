import { useEffect, useRef, useState } from 'react';
import type { Payment } from '../../../business';
import { useGame } from '../../../state/store';
import { type Move, moveOf, paidSince } from './moves';

/** Milliseconds a line about money stays. */
const STAYS = 3600;
/** The last payment that has been told. Kept while the game is open, so what was paid elsewhere is told at home. */
let told: Payment | undefined;

/** What money has just been spent on, or come in for, until a moment later. */
export function useMoves(): Move | null {
  const latest = useGame((s) => s.business!.money.latest);
  const [move, setMove] = useState<Move | null>(null);
  const timer = useRef(0);
  useEffect(() => {
    const next = moveOf(paidSince(latest, told));
    told = latest[0];
    if (!next) return;
    setMove(next);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMove(null), STAYS);
  }, [latest]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return move;
}
