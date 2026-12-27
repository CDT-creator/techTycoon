import type { Ref } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Icon } from '../kit';
import { BoxBack, BoxFront, BoxOpen, BoxSide } from './icons';
import { clickFor, isOpen, type Spot } from './useBoxCamera';

const VIEWS: { spot: Spot; label: string; icon: LucideIcon }[] = [
  { spot: 'front', label: 'Front', icon: BoxFront },
  { spot: 'side', label: 'Side', icon: BoxSide },
  { spot: 'back', label: 'Back', icon: BoxBack },
];

interface BoxViewsProps {
  ref: Ref<HTMLDivElement>;
  spot: Spot;
  turnTo(spot: Spot): void;
}

/** Stacked at the side of the box, in the same place as in the phone designer. */
export function BoxViews({ ref, spot, turnTo }: BoxViewsProps) {
  const open = isOpen(spot);
  const turn = (to: Spot) => {
    clickFor(spot, to);
    turnTo(to);
  };
  return (
    <div ref={ref} className="design-views box-views" role="group" aria-label="View">
      {VIEWS.map((v) => (
        <button key={v.spot} type="button" onClick={() => turn(v.spot)}>
          <Icon of={v.icon} />
          {v.label}
        </button>
      ))}
      <button type="button" aria-pressed={open} onClick={() => turnTo(open ? 'whole' : 'contents')}>
        <Icon of={BoxOpen} />
        Open
      </button>
    </div>
  );
}
