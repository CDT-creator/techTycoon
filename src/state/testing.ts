/** A company for the tests of the store: opened, with a phone on its way to the shops. */
import { type Business, waitingFor } from '../business';
import { template } from '../design/templates';
import type { PhoneDesign } from '../design/types';
import { FakeDrawer } from './fakes';
import { openGame } from './store';

export const COMPANY = {
  founder: 'Zoë',
  name: 'Moth & Lamp',
  logo: 'orbit',
  colour: '#f2663c',
} as const;

/** One player with a storage of their own, whose luck is the same every time. */
export function openCompany(seed: number, over: Partial<PhoneDesign> = {}, year = 2007) {
  const drawer = new FakeDrawer();
  const { useGame, keeper } = openGame(drawer);
  const get = useGame.getState;
  get().found(COMPANY);
  get().openBusiness(year);
  useGame.setState({ business: { ...get().business!, seed } });
  const { createdAt: _made, updatedAt: _then, ...plain } = template(year, 'middle', '01-01');
  const id = get().start({ ...plain, aim: 'everyday', name: 'Nightjar', ...over, id: 'model1' });
  get().lock(id);
  get().develop(id);

  /** Whatever the clock stands still for has been looked at. */
  const look = () => {
    const showing = get().business!.showing[0];
    if (showing) get().seen(showing);
  };
  /** Days until something waits. */
  const wait = (most = 500) => {
    for (let i = 0; i < most && !waitingFor(get().business!); i++) get().tick();
  };
  /** To a stop, or to the launch, with the plainest answers and past every paper. */
  const until = (stop: string) => {
    const answers: Record<string, () => boolean> = {
      prototype: () => get().answerPrototype('ok') || get().answerPrototype('second'),
      lab: () => get().answerLab('plan'),
      sample: () => get().answerSample('ok') || get().answerSample('fix'),
      price: () => get().settlePrice(),
    };
    for (let i = 0; i < 40; i++) {
      wait();
      const waiting = waitingFor(get().business!);
      if (waiting?.for === 'eyes') {
        if (waiting.showing.kind === stop) return;
        look();
      } else if (waiting?.for !== 'answer' || waiting.stop === stop) return;
      else answers[waiting.stop]!();
    }
    throw new Error(`Never at ${stop}`);
  };
  const business = (): Business => get().business!;
  return { drawer, useGame, keeper, get, id, look, wait, until, business };
}
