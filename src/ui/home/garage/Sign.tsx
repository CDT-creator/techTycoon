import { useState } from 'react';
import { sound } from '../../../audio';
import type { Company } from '../../../design/types';
import { SavesDialog } from '../../saves';
import { Mark } from '../LogoPicker';

/** The sign on the wall. Behind it are the other companies and their saves. */
export function Sign({ company }: { company: Company }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="garage-sign"
        aria-haspopup="dialog"
        onClick={() => {
          sound('open');
          setOpen(true);
        }}
      >
        <Mark logo={company.logo} name={company.name} size={27} />
        <b dir="auto">{company.name}</b>
        <span className="visually-hidden">Your companies</span>
      </button>
      <SavesDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
