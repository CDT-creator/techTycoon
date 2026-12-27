import type { Ref } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Tool } from '../device/Tool';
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
    <div ref={ref} className="design-views box-views" role="group" aria-label="View" data-clear>
      {VIEWS.map((v) => (
        <Tool key={v.spot} icon={v.icon} label={v.label} onClick={() => turn(v.spot)} />
      ))}
      <Tool
        icon={BoxOpen}
        label="Open"
        pressed={open}
        onClick={() => turnTo(open ? 'whole' : 'contents')}
      />
    </div>
  );
}
