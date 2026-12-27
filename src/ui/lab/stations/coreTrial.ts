import { useContext, useMemo, useRef, useState } from 'react';
import { sound } from '../../../audio';
import type { PhoneDesign } from '../../../design/types';
import type { EditPhone } from '../../design/panel';
import { type Peek, PeekContext } from '../../kit';
import { useStable } from '../../kit/shared';

/**
 * Lets a page follow a finger that only rests on a choice. `shown` is the phone as it
 * would be, for the pictures and sums of the page. `edit` and `peek` stand in for the
 * lab's own, which still hear of everything; only a real choice makes a sound.
 * `onStop` puts back whatever resting moved, such as the camera.
 */
export function useTrial(design: PhoneDesign, edit: EditPhone, onStop?: () => void) {
  const lab = useContext(PeekContext);
  const [tried, setTried] = useState<PhoneDesign | null>(null);
  const resting = useRef(false);
  const putBack = useStable(() => onStop?.());
  const peek = useMemo<Peek | null>(
    () =>
      lab && {
        show(action) {
          resting.current = true;
          try {
            lab.show(action);
          } finally {
            resting.current = false;
          }
        },
        stop() {
          lab.stop();
          setTried(null);
          putBack();
        },
      },
    [lab, putBack],
  );
  const choose: EditPhone = (change, group, note) => {
    if (!resting.current) sound('pick');
    setTried(resting.current ? change(design) : null);
    edit(change, group, note);
  };
  return { shown: tried ?? design, edit: choose, peek };
}
