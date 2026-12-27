import { useState } from 'react';
import { sound } from '../../../audio';
import type { BuyerId, PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { AimDialog } from './AimDialog';
import { called } from './people';

/** The question of who a phone is for: something to ask it with, and the dialog that asks. */
export function useAim(design: PhoneDesign) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const ask = () => {
    sound('open');
    setOpen(true);
  };
  const pick = (aim: BuyerId) => {
    const note = `Aimed ${design.name} at ${called(aim)}`;
    if (aim !== design.aim) useGame.getState().edit(design.id, (d) => ({ ...d, aim }), 'aim', note);
    close();
  };
  return { ask, dialog: open && <AimDialog design={design} onPick={pick} onClose={close} /> };
}
