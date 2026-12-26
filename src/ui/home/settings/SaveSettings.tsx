import { ClipboardPaste, KeyRound, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { sound } from '../../../audio';
import { type SaveData, useGame } from '../../../state/store';
import { Button, Dialog, SectionHeading, TextField } from '../../kit';
import { when } from '../recap';
import { readCode, saveCode } from '../saveCode';
import { currentSave, loadGame, startOver } from '../wholeGame';
import { Copyable } from './Copyable';

const phones = (n: number) => (n === 1 ? '1 phone' : n === 0 ? 'no phones' : `${n} phones`);

export function SaveSettings() {
  const [open, setOpen] = useState<'code' | 'load' | 'over' | null>(null);
  const close = () => setOpen(null);
  const lost = useGame((s) => s.saveFailed);
  return (
    <section>
      <SectionHeading
        title="Your game"
        hint={
          lost
            ? 'This browser is not storing the game. Take a save code with you before you close it.'
            : 'Saved in this browser as you go. A save code moves it to another phone.'
        }
      />
      <div className="home-pair">
        <Button icon={KeyRound} onClick={() => setOpen('code')}>
          Get a save code
        </Button>
        <Button icon={ClipboardPaste} onClick={() => setOpen('load')}>
          Use a save code
        </Button>
      </div>
      <Button icon={RotateCcw} wide onClick={() => setOpen('over')}>
        Start over
      </Button>
      <CodeDialog open={open === 'code'} onClose={close} />
      <LoadDialog open={open === 'load'} onClose={close} />
      <OverDialog open={open === 'over'} onClose={close} onSave={() => setOpen('code')} />
    </section>
  );
}

interface DialogProps {
  open: boolean;
  onClose(): void;
}

function CodeDialog({ open, onClose }: DialogProps) {
  const [code, setCode] = useState('');
  useEffect(() => {
    if (open) void saveCode(currentSave()).then(setCode);
  }, [open]);
  return (
    <Dialog open={open} title="Your save code" onClose={onClose}>
      <p className="home-say">
        Your company, every phone and your settings, squeezed into one long word. Keep it in a note
        or send it to yourself.
      </p>
      <Copyable label="Save code" text={code} rows={6} action="Copy the code" />
    </Dialog>
  );
}

/** Says what is in a code before anything is replaced. */
function LoadDialog({ open, onClose }: DialogProps) {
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
  useEffect(() => {
    if (!open) setText('');
  }, [open]);
  const bad = text.trim() !== '' && checked === text && !found;
  const now = currentSave();
  return (
    <Dialog
      open={open}
      title="Use a save code"
      onClose={onClose}
      actions={
        <Button
          kind="primary"
          disabled={!found}
          onClick={() => {
            sound('success');
            loadGame(found!);
          }}
        >
          Load this game
        </Button>
      }
    >
      <TextField
        label="Paste the code here"
        value={text}
        rows={5}
        placeholder="TECH1-…"
        error={bad ? 'That is not a whole save code. Copy all of it and try again.' : undefined}
        onChange={setText}
      />
      {found && (
        <p className="home-say" role="status">
          <b>{found.company!.name}</b>, run by {found.company!.founder}, with{' '}
          {phones(found.designs.length)}. {when(found.lastSeen, Date.now())} it was last played. It
          will take the place of {now.company?.name} and its {phones(now.designs.length)}.
        </p>
      )}
    </Dialog>
  );
}

function OverDialog({ open, onClose, onSave }: DialogProps & { onSave(): void }) {
  const { company, designs } = currentSave();
  return (
    <Dialog
      open={open}
      title={`Close ${company?.name}?`}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>Keep it</Button>
          <Button
            kind="danger"
            onClick={() => {
              sound('close');
              startOver();
            }}
          >
            Start over
          </Button>
        </>
      }
    >
      <p className="home-say">
        The company and its {phones(designs.length)} will be gone, and you begin again with a new
        name. Your sound and picture settings stay.
      </p>
      <Button size="s" icon={KeyRound} onClick={onSave}>
        Get a save code first
      </Button>
    </Dialog>
  );
}
