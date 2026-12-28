import { Lock, PenLine, RotateCcw, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { sound } from '../../../audio';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { backdate, tooNewFor } from '../../design/backdate';
import { figuresOf } from '../../design/figures';
import { mend } from '../../design/mend';
import { Button } from '../../kit';
import { NotSaved } from '../../saves';
import { Ink } from './Ink';
import { Paper, useFounder } from './Paper';
import { signatureOf } from './script';
import type { SheetProps } from './sections';
import { type Drawing, isName, packInk } from './signature';
import { SignaturePad } from './SignaturePad';
import { Signed } from './Signed';
import { useSpin } from './useSpin';

/** The line to sign on. A signed design is locked until somebody changes their mind. */
export function Signing({ design, edit }: SheetProps) {
  if (design.stage === 'locked') return <Signed design={design} />;
  const stops = figuresOf(design).problems.filter((p) => p.level === 'stop');
  if (stops.length)
    return <Refused design={design} edit={edit} reasons={stops.map((p) => p.title)} />;
  return <Unsigned key={design.id} design={design} />;
}

function Unsigned({ design }: { design: PhoneDesign }) {
  const founder = useFounder();
  const [drawn, setDrawn] = useState<Drawing | null>(null);
  const [written, setWritten] = useState(false);
  const spin = useSpin();
  const script = useMemo(() => signatureOf(founder), [founder]);
  const signed = written || (!!drawn && isName(drawn.strokes));

  const seal = () => {
    sound('lock');
    spin();
    useGame.getState().lock(design.id, drawn && !written ? packInk(drawn) : undefined);
  };
  return (
    <>
      <Paper design={design}>
        {written ? (
          <Ink strokes={script} written />
        ) : (
          <SignaturePad strokes={drawn?.strokes ?? []} onChange={setDrawn} />
        )}
        {!written && !drawn && <span className="sign-hint">Sign here with a finger</span>}
      </Paper>
      <div className="sign-keys">
        {written || drawn ? (
          <Button
            icon={RotateCcw}
            onClick={() => {
              sound('undo');
              setDrawn(null);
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
      <NotSaved />
      <p className="flight-note">
        Your name locks the design, and the first prototype is made from this sheet.
      </p>
    </>
  );
}

/** The phone put right, parts of a later year included, or null when no engineer could. */
const mendable = (d: PhoneDesign) => mend(tooNewFor(d, d.year).length ? backdate(d, d.year) : d);

interface RefusedProps extends Pick<SheetProps, 'design' | 'edit'> {
  reasons: string[];
}

/** Nobody signs for a phone that cannot be built. */
function Refused({ design, edit, reasons }: RefusedProps) {
  const mended = useMemo(() => mendable(design), [design]);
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
              edit((d) => mendable(d) ?? d, 'mend', `Let the engineers put ${design.name} right`);
            }}
          >
            Let the engineers fix it
          </Button>
        </div>
      )}
    </>
  );
}
