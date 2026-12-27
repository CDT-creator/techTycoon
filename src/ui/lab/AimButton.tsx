import { ChevronDown } from 'lucide-react';
import { buyerBy } from '../../design/buyers';
import type { PhoneDesign } from '../../design/types';
import { Icon } from '../kit';
import { Face } from './sheet/Face';
import { useAim } from './sheet/useAim';

/** Who the phone is for. Opens the five groups of buyers. */
export function AimButton({ design }: { design: PhoneDesign }) {
  const { ask, dialog } = useAim(design);
  return (
    <>
      <button type="button" onClick={ask}>
        <Face id={design.aim} round />
        <span className="visually-hidden">Made for</span>
        {buyerBy(design.aim).name}
        <Icon of={ChevronDown} size={13} />
      </button>
      {dialog}
    </>
  );
}
