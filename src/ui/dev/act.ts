import { sound } from '../../audio';
import { type Business, dateText, today } from '../../business';
import { changeTest, isTest, type World } from '../../state/dev';
import { useGame } from '../../state/store';
import type { Screen } from '../../state/types';
import { closeNewPhone, putOnBench } from '../home/starting';
import { toast } from '../kit';
import { closeDevPanel } from './open';
import { nameOf, type Run } from './run/days';

/** The open test company, as the rules see it. The panel is only there while there is one. */
export function useWorld(): World {
  const business = useGame((s) => s.business!);
  const designs = useGame((s) => s.designs);
  return { business, designs };
}
export function worldNow(): World {
  const { business, designs } = useGame.getState();
  return { business: business!, designs };
}

/** Changes a figure of the company. The panel stays open and shows it. */
export function changeCompany(change: (business: Business) => Business) {
  const done = changeTest(useGame, { business: change(worldNow().business) });
  sound(done ? 'success' : 'error');
}

/**
 * Goes where a run of days has ended, with a copy of the company from before it. Where the run never
 * began nothing changes, and the panel stays open with the reason. No day passes over a doubted box: only
 * the player can answer that.
 */
export function travel(what: string, go: (from: World) => Run & { stack?: Screen[] }) {
  // Before anything else: even the copy that is kept below would be one in a real company.
  if (!isTest(useGame.getState())) return;
  const from = worldNow();
  const [showing] = from.business.showing;
  if (showing?.kind === 'claim') {
    sound('error');
    toast({
      text: `Somebody doubts the box of ${nameOf(from, showing.design)}. Answer that first.`,
    });
    return;
  }
  const { world, held, stack = [{ name: 'home' }] } = go(from);
  if (world.business === from.business) {
    sound('error');
    toast({ text: held ?? 'You are there already.' });
    return;
  }
  useGame.getState().keepAuto(`Before dev mode: ${what}`, true);
  const { business, designs } = world;
  if (!changeTest(useGame, { business, designs, stack })) return;
  closeNewPhone();
  putOnBench(null);
  closeDevPanel();
  sound('success');
  const date = dateText(today(business));
  toast({ text: held ? `${date}. ${held}` : `It is ${date}.` });
}
