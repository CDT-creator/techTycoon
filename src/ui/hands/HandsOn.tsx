import { useState } from 'react';
import { type HandTrial, onRig, rigOpen, type TrialId } from '../../business';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Bench } from './Bench';
import { InHand } from './InHand';
import { OnTheRig } from './rig/OnTheRig';

type Place =
  { at: 'bench' } | { at: 'hand'; trial: HandTrial | null } | { at: 'rig'; test: TrialId };
const PLAY: Place = { at: 'hand', trial: null };

/**
 * A phone in the player's own hands. While it is in development there is a bench first, with the tests of
 * this round and the way to the rig. Any other phone is simply there to be held.
 */
export function HandsOn({ design, onDone }: { design: PhoneDesign; onDone(): void }) {
  // Asked anew each time: the phone may be shelved or ordered in another tab while this one lies open.
  const project = useGame(({ business }) =>
    business?.project?.design === design.id && rigOpen(business.project) ? business.project : null,
  );
  const [chosen, setPlace] = useState<Place>(project ? { at: 'bench' } : PLAY);
  const place = project ? chosen : PLAY;
  const leave = () => (project ? setPlace({ at: 'bench' }) : onDone());
  if (place.at === 'hand')
    return <InHand design={design} trial={place.trial} toBench={!!project} onDone={leave} />;
  if (place.at === 'rig' && onRig(place.test))
    return <OnTheRig design={design} project={project!} test={place.test} onDone={leave} />;
  return (
    <Bench
      design={design}
      project={project!}
      onDone={onDone}
      onHold={() => setPlace(PLAY)}
      onTry={(id) => setPlace(onRig(id) ? { at: 'rig', test: id } : { at: 'hand', trial: id })}
    />
  );
}
