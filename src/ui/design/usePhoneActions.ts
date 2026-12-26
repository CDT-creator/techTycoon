import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { toast } from '../kit';
import type { EditPhone } from './panel';
import { describe, surprise } from './surprise';

/** Back to where the player came from, or home when there is nowhere to go back to. */
export function leave() {
  const { stack, back, replace } = useGame.getState();
  if (stack.length > 1) back();
  else replace({ name: 'home' });
}

/** What the menu can do to a whole phone. */
export function usePhoneActions(design: PhoneDesign, edit: EditPhone, show: () => void) {
  const { id, name } = design;
  /** Everything but who it is. */
  const become = (next: PhoneDesign, group: string, note: string) => {
    edit(
      (d) => ({ ...structuredClone(next), id: d.id, createdAt: d.createdAt, name: d.name }),
      group,
      note,
    );
    show();
  };
  const surpriseMe = () => {
    // Read afresh, for another go from the message.
    const now = useGame.getState().designs.find((d) => d.id === id);
    if (!now) return;
    const made = surprise(now);
    sound('success');
    become(made, 'surprise', `Let chance redesign ${now.name}`);
    toast({ text: describe(made), action: { label: 'Again', run: surpriseMe } });
  };
  return {
    startFrom(starter: PhoneDesign) {
      sound('success');
      become(starter, 'starter', `Rebuilt ${name} from ${starter.name}`);
      toast({ text: `${name} now starts from ${starter.name}.` });
    },
    duplicate() {
      const { duplicate, replace } = useGame.getState();
      const copy = duplicate(id);
      if (!copy) return;
      sound('success');
      replace({ name: 'design', id: copy });
      toast({ text: `This is the copy. ${name} is safe on the shelf.` });
    },
    scrap() {
      sound('close');
      leave();
      useGame.getState().remove(id);
      // The same phone may be further down, for example under its box.
      useGame.setState(({ stack }) => {
        const left = stack.filter((s) => !('id' in s && s.id === id));
        return { stack: left.length ? left : [{ name: 'home' }] };
      });
      toast({
        text: `${name} is scrapped.`,
        action: {
          label: 'Undo',
          run: () => {
            const { restore, note } = useGame.getState();
            restore(design);
            note(`gone:${id}`, `Rescued ${name} from the scrap heap`, id);
          },
        },
      });
    },
    surprise: surpriseMe,
  };
}

export type PhoneActions = ReturnType<typeof usePhoneActions>;
