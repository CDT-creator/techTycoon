import { sound } from '../../audio';
import { useGame } from '../../state/store';

/** To the screen before this one, or home when a preview opened here. */
export function goBack() {
  sound('tap');
  const { stack, back, replace } = useGame.getState();
  if (stack.length > 1) back();
  else replace({ name: 'home' });
}
