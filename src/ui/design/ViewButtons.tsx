import { memo, type Ref } from 'react';
import { sound } from '../../audio';
import type { Focus } from '../../three/phone/model';
import { IconButton } from '../kit';
import { PhoneApart, PhoneBack, PhoneEdge, PhoneFront } from './icons';

interface ViewButtonsProps {
  ref: Ref<HTMLDivElement>;
  focus: Focus;
  turnTo(focus: Focus): void;
}

/** Stacked at the side of the phone, within reach of a thumb. */
export const ViewButtons = memo(function ViewButtons({ ref, focus, turnTo }: ViewButtonsProps) {
  const apart = focus === 'inside';
  const turn = (to: Focus) => {
    sound('tap');
    turnTo(to);
  };
  return (
    <div ref={ref} className="design-views" role="group" aria-label="View">
      <IconButton label="Front" icon={PhoneFront} onClick={() => turn('front')} />
      <IconButton label="Back of the phone" icon={PhoneBack} onClick={() => turn('back')} />
      <IconButton label="Edge" icon={PhoneEdge} onClick={() => turn('profile')} />
      <IconButton
        label="Pull apart"
        icon={PhoneApart}
        pressed={apart}
        onClick={() => {
          sound(apart ? 'close' : 'open');
          turnTo(apart ? 'whole' : 'inside');
        }}
      />
    </div>
  );
});
