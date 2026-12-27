import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudio } from '../../app/studio';
import type { PhoneDesign } from '../../design/types';
import type { Focus, PhoneModel } from '../../three/phone/model';
import { bareScreen } from '../../three/phone/screen';
import type { View } from '../../three/studio';
import { trialNow, useTrying } from '../lab/trying';

/** Pulled apart, the phone is wide enough to reach the view buttons on the right. */
const clearOfButtons = (view: View): View => ({
  ...view,
  distance: view.distance * 1.04,
  aspect: (view.aspect ?? 1) * 1.16,
  x: view.x + 1.1,
});

/** Views in which the screen is only a sliver beside what matters. */
const EDGES: Focus[] = ['profile', 'keys', 'top', 'bottom'];

interface Wanted {
  focus: Focus;
  /** Also undo any turning the player has done. */
  square: boolean;
  /** Exactly here, instead of where that part is usually looked at from. */
  view?: View;
}

/**
 * Turns the camera to parts of the phone. A choice in a panel changes the design
 * first and the model a moment later, so the view is worked out after both.
 */
export function useCamera(model: PhoneModel | null, design: PhoneDesign, start: Focus) {
  const { studio } = useStudio();
  const [wanted, setWanted] = useState<Wanted>({ focus: start, square: true });
  const last = useRef({ model, wanted: null as Wanted | null, view: '' });
  /** Where it was before a choice that is only being tried moved it. */
  const before = useRef<Wanted | null>(null);

  useEffect(() => {
    if (!studio || !model) return;
    const { focus, square } = wanted;
    model.apart = focus === 'inside' ? 1 : 0;
    const usual = model.viewOf(focus);
    const view = focus === 'inside' ? clearOfButtons(usual) : usual;
    const key = JSON.stringify(view);
    const was = last.current;
    last.current = { model, wanted, view: key };
    const asked = was.wanted !== wanted && (square || was.wanted?.focus !== focus);
    if (asked || was.model !== model) studio.look(wanted.view ?? view);
    else if (was.view !== key) {
      // The same part has changed size or place. The player's own angle is kept.
      const { distance, x, y, aspect } = view;
      studio.look({ distance, x, y, aspect });
    }
    // The design is here so that an undo or a remedy that resizes the phone is followed too.
  }, [studio, model, wanted, design]);

  const { focus } = wanted;
  useEffect(() => {
    if (!studio) return undefined;
    bareScreen(EDGES.includes(focus), studio.stage);
    studio.invalidate();
    return () => bareScreen(false, studio.stage);
  }, [studio, focus]);

  const now = useRef(wanted);
  useEffect(() => {
    now.current = wanted;
  }, [wanted]);
  const look = useCallback(
    (focus: Focus) => {
      const trial = trialNow();
      if (trial === 'counted') return;
      if (!trial) before.current = null;
      else if (studio) before.current ??= { ...now.current, square: true, view: studio.at() };
      setWanted({ focus, square: false });
    },
    [studio],
  );
  useEffect(
    () =>
      useTrying.subscribe(({ phone }) => {
        if (phone || !before.current) return;
        setWanted(before.current);
        before.current = null;
      }),
    [],
  );
  const turnTo = useCallback((focus: Focus) => {
    before.current = null;
    setWanted({ focus, square: true });
  }, []);
  return { focus, look, turnTo };
}
