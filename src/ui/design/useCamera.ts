import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudio } from '../../app/studio';
import type { PhoneDesign } from '../../design/types';
import type { Focus, PhoneModel } from '../../three/phone/model';
import type { View } from '../../three/studio';

/** Pulled apart, the phone is wide enough to reach the view buttons on the right. */
const clearOfButtons = (view: View): View => ({
  ...view,
  distance: view.distance * 1.04,
  aspect: (view.aspect ?? 1) * 1.16,
  x: view.x + 1.1,
});

interface Wanted {
  focus: Focus;
  /** Also undo any turning the player has done. */
  square: boolean;
}

/**
 * Turns the camera to parts of the phone. A choice in a panel changes the design
 * first and the model a moment later, so the view is worked out after both.
 */
export function useCamera(model: PhoneModel | null, design: PhoneDesign, start: Focus) {
  const { studio } = useStudio();
  const [wanted, setWanted] = useState<Wanted>({ focus: start, square: true });
  const last = useRef({ model, wanted: null as Wanted | null, view: '' });

  useEffect(() => {
    if (!studio || !model) return;
    const { focus, square } = wanted;
    model.apart = focus === 'inside' ? 1 : 0;
    const view = focus === 'inside' ? clearOfButtons(model.viewOf(focus)) : model.viewOf(focus);
    const key = JSON.stringify(view);
    const was = last.current;
    last.current = { model, wanted, view: key };
    const asked = was.wanted !== wanted && (square || was.wanted?.focus !== focus);
    if (asked || was.model !== model) studio.look(view);
    else if (was.view !== key) {
      // The same part has changed size or place. The player's own angle is kept.
      const { distance, x, y, aspect } = view;
      studio.look({ distance, x, y, aspect });
    }
    // The design is here so that an undo or a remedy that resizes the phone is followed too.
  }, [studio, model, wanted, design]);

  const look = useCallback((focus: Focus) => setWanted({ focus, square: false }), []);
  const turnTo = useCallback((focus: Focus) => setWanted({ focus, square: true }), []);
  return { focus: wanted.focus, look, turnTo };
}
