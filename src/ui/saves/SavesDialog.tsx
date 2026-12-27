import { useEffect, useRef, useState } from 'react';
import { sound } from '../../audio';
import { useGame } from '../../state/store';
import { closeNewPhone } from '../home/starting';
import { Dialog, toast } from '../kit';
import { play, startCompany } from './actions';
import { LoadDialog } from './CodeDialogs';
import { type Ask, Question } from './Questions';
import './saves.css';
import { SlotDetail } from './SlotDetail';
import { SlotList } from './SlotList';
import { whereKept } from './words';

export interface SavesDialogProps {
  open: boolean;
  onClose(): void;
}

/** The five companies, their copies and everything that can be done with them. */
export function SavesDialog({ open, onClose }: SavesDialogProps) {
  return (
    <Dialog open={open} title="Your companies" onClose={onClose}>
      <Saves onClose={onClose} />
    </Dialog>
  );
}

function Saves({ onClose }: { onClose(): void }) {
  const slots = useGame((s) => s.slots);
  const open = useGame((s) => s.slot);
  const kept = useGame(whereKept);
  const [chosen, setChosen] = useState(open || 1);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [loading, setLoading] = useState(false);
  /** What was done last, shown here because messages would be behind the dialog. */
  const [done, setDone] = useState('');
  const detail = useRef<HTMLDivElement>(null);
  // What was done is said at the top.
  useEffect(() => {
    if (done) detail.current?.scrollTo({ top: 0 });
  }, [done]);
  // The list shows what is stored, so the last changes have to be.
  useEffect(() => void useGame.getState().saveNow(), []);

  const choose = (slot: number) => {
    sound('tap');
    setChosen(slot);
    setDone('');
    detail.current?.scrollTo({ top: 0 });
    // Under the list on a narrow screen, so bring it into view there.
    detail.current?.scrollIntoView({ block: 'nearest' });
  };
  const slot = slots[chosen - 1]!;
  return (
    <div className="saves">
      <SlotList chosen={chosen} onChoose={choose} />
      <div ref={detail} className="saves-side">
        <p className="saves-done" role="status">
          {done}
        </p>
        <SlotDetail
          slot={slot}
          onAsk={(next) => {
            sound('open');
            setDone('');
            setAsk(next);
          }}
          onPlay={(n) => play(n) && onClose()}
          onNew={() => startCompany() && onClose()}
          onUseCode={() => setLoading(true)}
          onCopy={(n) => {
            const copy = useGame.getState().copySlot(n);
            if (!copy) return;
            sound('success');
            setChosen(copy);
            setDone(`This is the copy, in slot ${copy}. Slot ${n} has not changed.`);
          }}
        />
        <p className="k-hint">{kept}</p>
      </div>
      {ask && (
        <Question
          ask={ask}
          onClose={() => setAsk(null)}
          onDone={(text) => {
            sound('success');
            setAsk(null);
            setDone(text);
          }}
          onRestore={(n, copy) => {
            setAsk(null);
            if (!useGame.getState().restoreCopy(n, copy.id)) return;
            sound('success');
            closeNewPhone();
            toast({ text: `You are back at "${copy.name}".` });
            onClose();
          }}
        />
      )}
      {loading && <LoadDialog onClose={() => setLoading(false)} onDone={onClose} />}
    </div>
  );
}
