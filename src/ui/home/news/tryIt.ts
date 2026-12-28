import { sound } from '../../../audio';
import { type Arrival, mayBringUp, shelvesToday } from '../../../business';
import { useGame } from '../../../state/store';
import { modelName } from '../../../state/naming';
import { toast } from '../../kit';
import { leaveAt, setDepth, setPage, useLeft } from '../../lab/depths';
import { blankPhone } from '../blank';
import { putOnBench, startFrom } from '../starting';
import { fitted } from './fitted';
import { ownPhone } from './meaning';

/**
 * Takes something new to the lab: to the phone that is being drawn, at the page where it lies beside everything
 * else, or into a new phone that has it already.
 */
export function tryIt(arrival: Arrival) {
  const { designs, business, bringUp, go } = useGame.getState();
  if (!business) return;
  const { place, key, name } = arrival;
  const own = ownPhone(designs, business);
  // Back from the lab leads home, and not to yesterday's paper.
  useGame.setState({ stack: [{ name: 'home' }] });
  if (place?.at === 'lab' && place.page) {
    setPage(place.bench, place.page);
    // The ready-made answers have no pages.
    if (useLeft.getState().depth[place.bench] === 'simple') setDepth(place.bench, 'detailed');
  }
  if (own) {
    sound('open');
    // A phone that was begun before today does not know of it yet.
    if (mayBringUp(own, business)) bringUp(own.id);
    putOnBench(own.id);
    if (place?.at === 'lab') leaveAt(own.id, place.bench);
    go(place?.at === 'box' ? { name: 'box', id: own.id } : { name: 'design', id: own.id });
    return;
  }
  const { year, day } = shelvesToday(business);
  const phone = fitted(blankPhone(year, day), key)?.design ?? blankPhone(year, day);
  sound('success');
  const id = startFrom(phone, modelName(designs));
  if (place?.at === 'lab') leaveAt(id, place.bench);
  toast({ text: `A new phone, with ${name} in it.` });
}
