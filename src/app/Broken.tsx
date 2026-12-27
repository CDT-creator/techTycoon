import { useState } from 'react';
import { useGame } from '../state/store';
import { Button } from '../ui/kit';
import { SavesDialog } from '../ui/saves';
import { CodeDialog } from '../ui/saves/CodeDialogs';

interface BrokenProps {
  /** How often the game has broken since it was opened. */
  times: number;
  onRetry(): void;
}

/**
 * What stands there when a screen has broken. Going back is enough the first time. If it
 * breaks again the trouble is in the saved game, so there is a way to an earlier copy or
 * another company, and one to carry this company to safety.
 */
export function Broken({ times, onRetry }: BrokenProps) {
  const [open, setOpen] = useState<'companies' | 'code' | null>(null);
  const again = times > 1;
  const goHome = () => {
    useGame.setState((s) => ({ stack: [{ name: s.company ? 'home' : 'welcome' }] }));
    onRetry();
  };
  return (
    <div className="broken" role="alert">
      <h1>{again ? 'It went wrong again' : 'Something went wrong'}</h1>
      <p>
        {again
          ? 'Your designs are saved, but something in them trips the game. An earlier copy may be fine.'
          : 'Your designs are saved.'}
      </p>
      <div>
        {again && (
          <>
            <Button onClick={() => setOpen('companies')}>Your companies</Button>
            <Button onClick={() => setOpen('code')}>Save code</Button>
          </>
        )}
        <Button kind="primary" onClick={goHome}>
          Go back
        </Button>
      </div>
      <SavesDialog
        open={open === 'companies'}
        onClose={() => {
          setOpen(null);
          goHome();
        }}
      />
      {open === 'code' && <CodeDialog onClose={() => setOpen(null)} />}
    </div>
  );
}
