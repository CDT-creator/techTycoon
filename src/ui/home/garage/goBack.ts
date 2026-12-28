import { sound } from '../../../audio';
import { BEFORE_ORDER, useGame } from '../../../state/store';
import { toast } from '../../kit';
import { go } from './go';

/** Back to the copy the game kept before the last stock order, when nothing else can help any more. */
export function goBackBeforeOrder() {
  const { slot, slots, restoreCopy } = useGame.getState();
  const copy = slots[slot - 1]?.copies.find((c) => c.name.startsWith(BEFORE_ORDER));
  if (!copy) {
    // Without a store there are no copies. The list of companies has whatever else there is.
    toast({ text: 'There is no copy from before an order here.' });
    return go({ name: 'settings' }, 'error');
  }
  if (!restoreCopy(slot, copy.id)) return sound('error');
  sound('success');
  toast({ text: 'You are back before the order. The money is, too.' });
}
