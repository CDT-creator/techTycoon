import { useMemo } from 'react';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { AboutDialog } from './AboutDialog';
import { MenuDialog } from './MenuDialog';
import type { EditPhone } from './panel';
import { readyFor, shelvesOf } from './shelf';
import { StarterDialog } from './StarterDialog';
import type { PhoneActions } from './usePhoneActions';

export type DialogName = 'about' | 'menu' | 'starters';

interface DialogsProps {
  open: DialogName | null;
  setOpen(dialog: DialogName | null): void;
  design: PhoneDesign;
  edit: EditPhone;
  actions: PhoneActions;
}

/** The dialogs of the designer, one at a time. */
export function Dialogs({ open, setOpen, design, edit, actions }: DialogsProps) {
  const close = () => setOpen(null);
  const business = useGame((s) => s.business);
  const ready = useMemo(() => readyFor(design, business), [design, business]);
  switch (open) {
    case 'about':
      return <AboutDialog design={design} edit={edit} onClose={close} />;
    case 'menu':
      return (
        <MenuDialog
          design={design}
          ready={ready}
          concept={!shelvesOf(design, business)}
          {...actions}
          starters={() => setOpen('starters')}
          onClose={close}
        />
      );
    case 'starters':
      return (
        <StarterDialog
          ready={ready}
          year={design.year}
          onPick={(starter) => {
            close();
            actions.startFrom(starter);
          }}
          onClose={close}
        />
      );
    default:
      return null;
  }
}
