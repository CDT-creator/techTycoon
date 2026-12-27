import { Check } from 'lucide-react';
import type { PhoneDesign } from '../../../design/types';
import { Icon } from '../../kit';

interface TagProps {
  design: PhoneDesign;
  /** For the shelf, where there is no room for the year. */
  small?: boolean;
}

/** A paper label with what a phone is called and how far it has got. */
export function Tag({ design, small }: TagProps) {
  const signed = design.stage === 'locked';
  return (
    <span className="garage-tag" data-small={small || undefined}>
      <b dir="auto">{design.name}</b>
      <span className="figure">
        {!small && `${design.year}, `}
        {signed ? 'signed off' : 'draft'}
        {signed && !small && <Icon of={Check} size={14} />}
      </span>
    </span>
  );
}
