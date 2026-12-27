import { Lock, LockOpen, PenLine, RotateCcw, Wrench } from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { sound } from '../../../audio';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { figuresOf } from '../../design/figures';
import { mend } from '../../design/mend';
import { CompanyMark } from '../../device/CompanyMark';
import { Button } from '../../kit';
import { Ink } from './Ink';
import type { Stroke } from './ink';
import { signatureOf } from './script';
import type { SheetProps } from './sections';
import { SignaturePad } from './SignaturePad';
import './sign.css';
import { useSpin } from './useSpin';

/** What was drawn on each sheet, while the game is open. Later visits see the name written out. */
const signatures = new Map<string, Stroke[]>();

/** The line to sign on. A signed design is locked until somebody changes their mind. */
export function Signing({ design, edit }: SheetProps) {
  if (design.stage === 'locked') return <Signed design={design} />;
  const stops = figuresOf(design).problems.filter((p) => p.level === 'stop');
  if (stops.length)
    return <Refused design={design} edit={edit} reasons={stops.map((p) => p.title)} />;
  return <Unsigned key={design.id} design={design} />;
}

const useFounder = () => useGame((s) => s.company?.founder || 'The founder');

function Unsigned({ design }: { design: PhoneDesign }) {
  const founder = useFounder();
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [written, setWritten] = useState(false);
  const spin = useSpin();
  const script = useMemo(() => signatureOf(founder), [founder]);
  const signed = written || strokes.length > 0;

  const seal = () => {
    if (written) signatures.delete(design.id);
    else signatures.set(design.id, strokes);
    sound('lock');
    spin();
    useGame.getState().lock(design.id);
  };
  return (
    <>
      <Paper design={design} founder={founder}>
        {written ? (
          <Ink strokes={script} written />
        ) : (
          <SignaturePad strokes={strokes} onChange={setStrokes} />
        )}
        {!signed && <span className="sign-hint">Sign here with a finger</span>}
      </Paper>
      <div className="sign-keys">
        {signed ? (
          <Button
            icon={RotateCcw}
            onClick={() => {
              sound('undo');
              setStrokes([]);
              setWritten(false);
            }}
          >
            Start again
          </Button>
        ) : (
          <Button
            icon={PenLine}
            onClick={() => {
              sound('pick');
              setWritten(true);
            }}
          >
            Write my name
          </Button>
        )}
        <Button kind="primary" icon={Lock} disabled={!signed} onClick={seal}>
          Lock the design
        </Button>
      </div>
      <p className="flight-note">
        Your name locks the design. Development, testing and the launch arrive with the next step of
        the game. Until then you can reopen it whenever you like.
      </p>
    </>
  );
}

/** Signed, sealed and waiting for the rest of the company to be built. */
function Signed({ design }: { design: PhoneDesign }) {
  const founder = useFounder();
  const drawn = signatures.get(design.id);
  return (
    <>
      <Paper design={design} founder={founder} sealed>
        {drawn ? <SignaturePad strokes={drawn} /> : <Ink strokes={signatureOf(founder)} />}
      </Paper>
      <div className="flight-says">
        <h3>{design.name} is signed off</h3>
        <p>
          The design is locked and this is as far as it goes for now. Development, testing and the
          launch arrive with the next step of the game, and will start from this sheet.
        </p>
        <p>Changing anything opens it again, and then it needs a new signature.</p>
      </div>
      <div className="sign-keys">
        <Button
          icon={LockOpen}
          onClick={() => {
            sound('open');
            useGame.getState().unlock(design.id);
          }}
        >
          Reopen the design
        </Button>
      </div>
    </>
  );
}

interface RefusedProps extends Pick<SheetProps, 'design' | 'edit'> {
  reasons: string[];
}

/** Nobody signs for a phone that cannot be built. */
function Refused({ design, edit, reasons }: RefusedProps) {
  const mended = useMemo(() => mend(design), [design]);
  return (
    <>
      <div className="flight-says">
        <h3>It cannot be signed yet</h3>
        <p>
          A signature sends it to the factory, and the factory cannot build this:{' '}
          {reasons.map((r) => r[0]!.toLowerCase() + r.slice(1)).join('; ')}.
        </p>
      </div>
      {mended && (
        <div className="sign-keys">
          <Button
            kind="primary"
            icon={Wrench}
            onClick={() => {
              sound('success');
              edit((d) => mend(d) ?? d, 'mend', `Let the engineers put ${design.name} right`);
            }}
          >
            Let the engineers fix it
          </Button>
        </div>
      )}
    </>
  );
}

interface PaperProps {
  design: PhoneDesign;
  founder: string;
  sealed?: boolean;
  children: ReactNode;
}

function Paper({ design, founder, sealed, children }: PaperProps) {
  const company = useGame((s) => s.company);
  return (
    <div className="sign-paper" data-sealed={sealed || undefined}>
      <p>
        I have read this sheet and want <strong>{design.name}</strong> built the way it stands.
      </p>
      <div className="sign-line">{children}</div>
      <footer>
        <span>
          {founder}
          {company && <>, {company.name}</>}
        </span>
      </footer>
      {sealed && company && (
        <span className="sign-seal">
          <CompanyMark company={company} size={34} />
        </span>
      )}
    </div>
  );
}
