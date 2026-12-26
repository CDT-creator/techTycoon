import type { Ref } from 'react';
import { IconButton } from '../kit';
import { BoxBack, BoxFront, BoxOpen, BoxSide } from './icons';
import { clickFor, isOpen, type Spot } from './useBoxCamera';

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
    <div ref={ref} className="design-views" role="group" aria-label="View">
      <IconButton label="Front" icon={BoxFront} onClick={() => turn('front')} />
      <IconButton label="Side" icon={BoxSide} onClick={() => turn('side')} />
      <IconButton label="Back" icon={BoxBack} onClick={() => turn('back')} />
      <IconButton
        label="Open the box"
        icon={BoxOpen}
        pressed={open}
        onClick={() => turnTo(open ? 'whole' : 'contents')}
      />
    </div>
  );
}
