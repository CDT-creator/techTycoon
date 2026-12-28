import { sound, type SoundName } from '../../../audio';
import { type Showing, yearToday } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { type Screen, useGame } from '../../../state/store';
import { toast } from '../../kit';
import { nextModel } from '../../product/next';
import { offerNewPhone, putOnBench, takeHome } from '../starting';

export const go = (screen: Screen, noise: SoundName = 'open') => {
  sound(noise);
  useGame.getState().go(screen);
};

/** A phone's own page: of the shops once it was launched, of the lab before. */
export function openPage({ id }: PhoneDesign) {
  const { business } = useGame.getState();
  const launched = business?.products.some((p) => p.design === id);
  go(launched ? { name: 'product', id } : { name: 'device', id });
}

/** Whatever has to be seen before the clock goes on. */
export function look(showing: Showing) {
  switch (showing.kind) {
    case 'launch':
      return go({ name: 'launch', id: showing.design }, 'success');
    case 'closed':
      return go({ name: 'product', id: showing.design });
    case 'claim':
      return go({ name: 'doubt', id: showing.design });
    default:
      return go({ name: 'news', year: yearToday(useGame.getState().business!) });
  }
}

export const letDaysPass = () => {
  sound('pick');
  useGame.getState().setRunning(true);
};

/** Puts a signed phone into development, lays it on the bench and winds the clock. */
export function startDevelopment(design: PhoneDesign): boolean {
  const { develop, setRunning } = useGame.getState();
  if (!develop(design.id)) {
    sound('error');
    return false;
  }
  sound('success');
  takeHome(design.id);
  putOnBench(null);
  setRunning(true);
  return true;
}

/** Brings a phone of another year to today, and says when it wants a new signature. */
export function bringToToday(design: PhoneDesign) {
  if (!useGame.getState().bringUp(design.id)) return sound('error');
  sound('success');
  const now = useGame.getState().designs.find((d) => d.id === design.id)!;
  toast({
    text:
      now.stage === 'locked'
        ? `${design.name} is a phone of today now. Your signature still holds.`
        : `Something in ${design.name} no longer works today, so it was changed. It wants a new signature.`,
  });
}

/** A copy of a phone that was sold, for the one after it. */
export function drawNextModel({ id }: PhoneDesign) {
  const copy = nextModel(id);
  if (!copy) return;
  putOnBench(copy);
  go({ name: 'design', id: copy });
}

export const drawNewPhone = () => {
  sound('open');
  offerNewPhone();
};
