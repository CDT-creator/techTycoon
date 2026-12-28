import { useState } from 'react';
import { type HandTrial, onRig, rigOpen, type TrialId } from '../../business';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Bench } from './Bench';
import { InHand } from './InHand';
import { OnTheRig } from './rig/OnTheRig';

type Place =
  { at: 'bench' } | { at: 'hand'; trial: HandTrial | null } | { at: 'rig'; test: TrialId };

/**
 * A phone in the player's own hands. While it is in development there is a bench first, with the tests of
 * this round and the way to the rig. Any other phone is simply there to be held.
 */
export function HandsOn({ design, onDone }: { design: PhoneDesign; onDone(): void }) {
  const bench = useGame((s) => {
    const project = s.business?.project;
    return project?.design === design.id && rigOpen(project);
  });
  const [place, setPlace] = useState<Place>(bench ? { at: 'bench' } : { at: 'hand', trial: null });
  const leave = () => (bench ? setPlace({ at: 'bench' }) : onDone());
  switch (place.at) {
    case 'bench':
      return (
        <Bench
          design={design}
          onDone={onDone}
          onHold={() => setPlace({ at: 'hand', trial: null })}
          onTry={(id) => setPlace(onRig(id) ? { at: 'rig', test: id } : { at: 'hand', trial: id })}
        />
      );
    case 'hand':
      return <InHand design={design} trial={place.trial} toBench={bench} onDone={leave} />;
    case 'rig':
      return onRig(place.test) ? (
        <OnTheRig design={design} test={place.test} onDone={leave} />
      ) : null;
  }
}
