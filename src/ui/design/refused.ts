import { whyFrozen } from '../../business';
import type { PhoneDesign } from '../../design/types';
import { type GameState, useGame } from '../../state/store';
import { toast } from '../kit';

/**
 * Changes a design, and says why where that is refused. A phone on the bench keeps all but its box and
 * its buyers, and one that was ordered or sold keeps everything.
 */
export function editOrSay(...change: Parameters<GameState['edit']>) {
  const find = (): PhoneDesign | undefined =>
    useGame.getState().designs.find((d) => d.id === change[0]);
  const before = find();
  useGame.getState().edit(...change);
  if (!before || find() !== before) return;
  const why = whyFrozen(before, useGame.getState().business);
  if (why) toast({ text: why });
}
