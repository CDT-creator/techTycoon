import type { CopyInfo, GameState, SlotInfo } from '../../state/store';
import { when } from '../home/recap';

export const phones = (n: number) => (n === 0 ? 'no phones' : n === 1 ? '1 phone' : `${n} phones`);

export const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const clock = (at: number) =>
  new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const FEW = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** "Just now", "Two minutes ago" and, once the clock says more, "Yesterday evening, 18:05". */
export function moment(at: number, now = Date.now()): string {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${FEW[minutes] ?? minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  return `${when(at, now)}, ${clock(at)}`;
}

/** "3 May, 18:05", which is still true tomorrow. */
export const stamp = (at: number) =>
  `${new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${clock(at)}`;

/** "4 phones, yesterday evening" */
export const summary = (s: SlotInfo, now = Date.now()) =>
  `${phones(s.phones)}, ${lower(when(s.lastPlayed, now))}`;

/** "Yesterday evening, 18:05, with 4 phones" */
export const copyLine = (c: CopyInfo, now = Date.now()) =>
  c.damaged
    ? 'Damaged. It cannot be opened any more.'
    : `${moment(c.at, now)}, with ${phones(c.phones)}`;

/** Where the game is kept at the moment, in plain words. */
export function whereKept({ cloud, saveFailed }: Pick<GameState, 'cloud' | 'saveFailed'>): string {
  if (saveFailed)
    return 'Nothing is keeping your game at the moment. Take a save code with you before you close it.';
  switch (cloud) {
    case 'on':
      return 'Saved as you go, and kept in your private store for your other devices.';
    case 'looking':
      return 'Saved as you go. Looking for your private store.';
    case 'trouble':
      return 'Saved in this browser as you go. Your private store cannot be reached, so it will catch up later.';
    case 'off':
      return 'Saved in this browser as you go. A save code moves a company to another device.';
  }
}
