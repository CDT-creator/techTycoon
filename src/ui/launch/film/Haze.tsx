import { createPortal } from 'react-dom';
import { overlay } from '../../../app/overlay';
import { type Beat, closeUp } from './takes';

/** The lamps behind the product up close. It lies under the 3D view, so it is put beside the room. */
export function Haze({ beat }: { beat: Beat }) {
  const at = closeUp(beat);
  if (at < 0) return null;
  return createPortal(
    <div className="reveal-haze" aria-hidden key={beat}>
      <i data-side={at % 2 ? 'left' : undefined} />
    </div>,
    overlay(),
  );
}
