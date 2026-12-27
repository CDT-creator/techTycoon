import { sound } from '../../audio';
import { useGame } from '../../state/store';
import { closeNewPhone } from '../home/starting';
import { toast } from '../kit';

const game = () => useGame.getState();

/** Goes on with another company. The one being played is saved first. */
export function play(slot: number): boolean {
  const already = game().slot === slot;
  if (!game().openSlot(slot)) return false;
  if (already) return true;
  sound('success');
  closeNewPhone();
  toast({ text: `This is ${game().company?.name}.` });
  return true;
}

/** Removes a company for good. When it was being played, another one opens in its place. */
export function removeCompany(slot: number, name: string) {
  const open = game().slot === slot;
  game().removeSlot(slot);
  if (!open) return;
  closeNewPhone();
  const next = game().company;
  toast({ text: next ? `${name} is removed. This is ${next.name}.` : `${name} is removed.` });
}

/** Off to the first screen, with a way back for a moment. */
export function startCompany(): boolean {
  const { slot, company, newSlot } = game();
  if (!newSlot()) return false;
  sound('open');
  closeNewPhone();
  if (company && slot)
    toast({
      text: `${company.name} is saved in slot ${slot}.`,
      action: { label: 'Go back', run: () => play(slot) },
    });
  return true;
}
