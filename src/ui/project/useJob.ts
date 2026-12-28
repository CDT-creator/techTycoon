import { useMemo } from 'react';
import { type Cents, type Job, jobOf, spendable, yearToday } from '../../business';
import { sound } from '../../audio';
import { imperial } from '../../design/engineering';
import { useGame } from '../../state/store';
import { toast } from '../kit';

export interface StopProps {
  job: Job;
}

/** The phone on the bench with everything that is known about it, or null when the bench is free. */
export function useJob(): Job | null {
  const business = useGame((s) => s.business);
  const designs = useGame((s) => s.designs);
  return useMemo(() => jobOf(business, designs), [business, designs]);
}

/**
 * Back to the garage once an answer has been written down, with a sentence on what was decided. Where the rules
 * refused it, the question stays.
 */
export function settle(done: boolean, said?: string): boolean {
  sound(done ? 'success' : 'error');
  if (!done) return false;
  useGame.getState().back();
  if (said) toast({ text: said });
  return true;
}

/** Why an answer cannot be paid for, or null when it can. The bank lends by itself, but not without end. */
export const tooDear = ({ business }: Job, money: Cents): string | null =>
  money > spendable(business, yearToday(business)) ? 'More than the bank will lend you.' : null;

const asWritten = (text: string) => text;
/** Writes the sentences of the rules as the player reads lengths and weights. */
export const useWords = () =>
  useGame((s) => (s.settings.units === 'imperial' ? imperial : asWritten));
