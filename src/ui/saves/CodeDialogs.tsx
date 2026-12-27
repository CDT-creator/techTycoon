import { useEffect, useState } from 'react';
import { sound } from '../../audio';
import { type SaveData, useGame } from '../../state/store';
import { when } from '../home/recap';
import { readCode, saveCode } from '../home/saveCode';
import { Copyable } from '../home/settings/Copyable';
import { closeNewPhone } from '../home/starting';
import { Button, Dialog, TextField, toast } from '../kit';
import './saves.css';
import { phones } from './words';

/** The save code of one company. Without a `slot` it is the one being played. */
export function CodeDialog({ slot, onClose }: { slot?: number; onClose(): void }) {
  const [save] = useState(() => useGame.getState().saveOf(slot));
  const lost = useGame((s) => s.saveFailed);
  const [code, setCode] = useState('');
  useEffect(() => {
    if (save) void saveCode(save).then(setCode);
  }, [save]);
  return (
    <Dialog open title={`Save code of ${save?.company?.name}`} onClose={onClose}>
      <div className="saves-ask">
        <p className="home-say">
          {lost && 'This browser forgets the game when you close it. '}
          The company, every phone and your settings, squeezed into one long word. Keep it in a note
          or send it to yourself.
        </p>
        <Copyable label="Save code" text={code} rows={lost ? 2 : 3} action="Copy the code" />
      </div>
    </Dialog>
  );
}

/** Says what is in a code and where it goes before anything happens. */
export function LoadDialog({ onClose, onDone }: { onClose(): void; onDone?(): void }) {
  const free = useGame((s) => s.slots.find((x) => !x.company && !x.damaged)?.slot);
  const [text, setText] = useState('');
  const [found, setFound] = useState<SaveData | null>(null);
  const [checked, setChecked] = useState('');
  useEffect(() => {
    let wanted = true;
    void readCode(text).then((save) => {
      if (!wanted) return;
      setFound(save);
      setChecked(text);
    });
    return () => {
      wanted = false;
    };
  }, [text]);
  const bad = text.trim() !== '' && checked === text && !found;
  const add = () => {
    const slot = found && useGame.getState().addGame(found);
    if (!slot) return;
    sound('success');
    closeNewPhone();
    toast({ text: `${found.company!.name} is in slot ${slot}, ready to play.` });
    onClose();
    onDone?.();
  };
  return (
    <Dialog
      open
      title="Use a save code"
      onClose={onClose}
      actions={
        <Button kind="primary" disabled={!found || !free} onClick={add}>
          {free ? `Put it in slot ${free}` : 'No free slot'}
        </Button>
      }
    >
      <div className="saves-ask">
        <TextField
          label="Paste the code here"
          value={text}
          rows={2}
          placeholder="TECH1-…"
          error={bad ? 'That is not a whole save code. Copy all of it and try again.' : undefined}
          onChange={setText}
        />
        {found && (
          <p className="home-say" role="status">
            <b>{found.company!.name}</b>, run by {found.company!.founder || 'nobody yet'}, with{' '}
            {phones(found.designs.length)}. {when(found.lastSeen, Date.now())} it was last played.{' '}
            {free
              ? 'Your other companies stay as they are.'
              : 'All five slots are taken, so remove a company first.'}
          </p>
        )}
      </div>
    </Dialog>
  );
}
