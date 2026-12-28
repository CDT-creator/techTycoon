import { type Cents, type Payment, paymentName } from '../../../business';

/** Money that has just moved, in a line: how much, and what for. */
export interface Move {
  key: string;
  amount: Cents;
  name: string;
}

/** The payments since one that was seen last, the newest first. None when that one is no longer known. */
export function paidSince(latest: readonly Payment[], seen: Payment | undefined): Payment[] {
  const at = seen ? latest.indexOf(seen) : -1;
  return at < 0 ? [] : latest.slice(0, at);
}

/** Several payments as one line: they are named if they were all for one thing, else only added up. */
export function moveOf(payments: readonly Payment[]): Move | null {
  const [newest] = payments;
  if (!newest) return null;
  const kinds = [...new Set(payments.map((p) => p.kind))];
  const largest = payments.reduce((a, b) => (Math.abs(b.amount) > Math.abs(a.amount) ? b : a));
  const more = kinds.length - 1;
  return {
    key: `${newest.day} ${payments.map((p) => p.amount).join()}`,
    amount: payments.reduce((sum, p) => sum + p.amount, 0),
    name: `${paymentName(largest.kind)}${more ? ` and ${more} more` : ''}`,
  };
}
