import { Copy, FolderOpen } from 'lucide-react';
import { useMemo } from 'react';
import { sound } from '../../audio';
import { copyForTests, isTest } from '../../state/dev';
import { useGame } from '../../state/store';
import { Button, toast } from '../kit';
import { closeNewPhone, putOnBench } from '../home/starting';
import { MARKER } from './marker';
import { closeDevPanel } from './open';

/** What dev mode says while a real company is open: it only ever works on a copy. */
export function Offer() {
  const company = useGame((s) => s.company);
  const ready = useGame((s) => !!s.business);
  const full = useGame((s) => s.slots.every((slot) => slot.company || slot.damaged));
  const why = !ready
    ? 'Open a company for business first.'
    : full
      ? 'All five places are taken. Remove a company in the settings first.'
      : null;
  const slots = useGame((s) => s.slots);
  const others = useMemo(
    () =>
      slots.filter(({ slot, company: there }) => {
        const save = there && useGame.getState().saveOf(slot);
        return save && isTest(save);
      }),
    [slots],
  );
  const enter = (done: boolean, text: string) => {
    sound(done ? 'success' : 'error');
    if (!done) return;
    closeNewPhone();
    putOnBench(null);
    closeDevPanel();
    toast({ text });
  };
  const copy = () => {
    const slot = copyForTests(useGame);
    enter(!!slot, `This is the copy, in place ${slot}. The key at the top opens dev mode.`);
  };
  return (
    <div className="dev-panel dev-offer" data-marker={MARKER}>
      <p>
        {company ? `${company.name} is a real company, and` : 'A real company is safe here:'} dev
        mode never changes one. It works on a copy in a place of its own, with “(Dev)” after its
        name.
      </p>
      {why && <p className="k-hint">{why}</p>}
      <Button kind="primary" icon={Copy} disabled={!!why} onClick={copy}>
        Try it on a copy
      </Button>
      {others.map(({ slot, company: other }) => (
        <Button
          key={slot}
          icon={FolderOpen}
          onClick={() => enter(useGame.getState().openSlot(slot), `This is ${other!.name}.`)}
        >
          Open {other!.name}, in place {slot}
        </Button>
      ))}
    </div>
  );
}
