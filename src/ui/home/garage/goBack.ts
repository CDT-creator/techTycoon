import { sound } from '../../../audio';
import { BEFORE_ORDER, type CopyInfo, useGame } from '../../../state/store';
import { toast } from '../../kit';

/** The copy from before the last stock order, if one can be opened. A company that never ordered has none. */
export const beforeOrder = (copies: readonly CopyInfo[]) =>
  copies.find((c) => c.name.startsWith(BEFORE_ORDER) && !c.damaged);

/** Back to that copy, when nothing else can help any more. */
export function goBackTo(copy: CopyInfo) {
  const { slot, restoreCopy } = useGame.getState();
  if (!restoreCopy(slot, copy.id)) return sound('error');
  sound('success');
  toast({ text: 'You are back before the order. The money is, too.' });
}
