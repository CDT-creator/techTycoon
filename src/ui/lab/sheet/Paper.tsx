import { type ReactNode, useMemo } from 'react';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { CompanyMark } from '../../device/CompanyMark';
import { Ink, InkPaths } from './Ink';
import { signatureOf } from './script';
import './sign.css';
import { unpackInk } from './signature';
import { PEN, smoothed } from './SignaturePad';

export const useFounder = () => useGame((s) => s.company?.founder || 'The founder');

interface PaperProps {
  design: PhoneDesign;
  sealed?: boolean;
  children: ReactNode;
}

/** The slip at the end of the sheet, with a line to sign on. */
export function Paper({ design, sealed, children }: PaperProps) {
  const founder = useFounder();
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

/** The slip as it was left: signed by hand or written out, with the company's seal on it. */
export function SignedPaper({ design }: { design: PhoneDesign }) {
  const founder = useFounder();
  const drawing = useMemo(() => unpackInk(design.signature), [design.signature]);
  return (
    <Paper design={design} sealed>
      {drawing ? (
        <svg
          className="sign-pad"
          viewBox={`0 0 ${drawing.width} ${drawing.height}`}
          preserveAspectRatio="xMinYMid meet"
          role="img"
          aria-label="Your signature"
        >
          <InkPaths strokes={smoothed(drawing.strokes)} nib={PEN} />
        </svg>
      ) : (
        <Ink strokes={signatureOf(founder)} />
      )}
    </Paper>
  );
}
