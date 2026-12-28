import type { ComponentType } from 'react';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Button, Empty } from '../kit';
import { ClaimsDesk } from './claims/ClaimsDesk';
import { DoubtPage } from './claims/DoubtPage';
import { HandsOn } from './HandsOn';

interface OnePhone {
  design: PhoneDesign;
  onDone(): void;
}

/** A screen about one phone, or a way home when that phone is gone. */
function screenFor(Page: ComponentType<OnePhone>) {
  return function PhoneScreen({ id }: { id: string }) {
    const design = useGame((s) => s.designs.find((d) => d.id === id));
    const back = useGame((s) => s.back);
    if (design) return <Page key={id} design={design} onDone={back} />;
    return (
      <div className="lab-gone">
        <Empty
          title="This phone is no longer here"
          action={<Button onClick={back}>Go back</Button>}
        >
          It may have been scrapped.
        </Empty>
      </div>
    );
  };
}

export const HandsScreen = screenFor(HandsOn);
export const ClaimsScreen = screenFor(ClaimsDesk);
export const DoubtScreen = screenFor(DoubtPage);
