import { ClipboardPaste, KeyRound, LibraryBig } from 'lucide-react';
import { useState } from 'react';
import { useGame } from '../../../state/store';
import { Button, SectionHeading } from '../../kit';
import { SavesDialog } from '../../saves';
import { CodeDialog, LoadDialog } from '../../saves/CodeDialogs';
import { whereKept } from '../../saves/words';

/** Your companies, their copies, and the save code that carries one to another device. */
export function SaveSettings() {
  const [open, setOpen] = useState<'saves' | 'code' | 'load' | null>(null);
  const close = () => setOpen(null);
  const kept = useGame(whereKept);
  const founded = useGame((s) => s.company !== null);
  return (
    <section>
      <SectionHeading title="Saves" hint={kept} />
      <Button icon={LibraryBig} wide onClick={() => setOpen('saves')}>
        Your companies and their copies
      </Button>
      <div className="home-pair">
        {founded && (
          <Button icon={KeyRound} onClick={() => setOpen('code')}>
            Get a save code
          </Button>
        )}
        <Button icon={ClipboardPaste} onClick={() => setOpen('load')}>
          Use a save code
        </Button>
      </div>
      <SavesDialog open={open === 'saves'} onClose={close} />
      {open === 'code' && <CodeDialog onClose={close} />}
      {open === 'load' && <LoadDialog onClose={close} />}
    </section>
  );
}
