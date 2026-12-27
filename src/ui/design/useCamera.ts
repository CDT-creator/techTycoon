import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudio } from '../../app/studio';
import type { PhoneDesign } from '../../design/types';
import type { Focus, PhoneModel } from '../../three/phone/model';
import { bareScreen } from '../../three/phone/screen';
import { isEdgeOn } from '../../three/phone/views';
import type { View } from '../../three/studio';
import { trialNow, useTrying } from '../lab/trying';

/** Pulled apart, the phone is wide enough to reach the view keys on the right. */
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
  const last = useRef({ model, wanted: null as Wanted | null, view: null as View | null });
  /** Where it was before a choice that is only being tried moved it. */
  const before = useRef<Wanted | null>(null);
  /** Grows when the model has caught up with a change a moment later, as with a held dial. */
  const [rebuilt, setRebuilt] = useState(0);
  useEffect(() => {
    if (!model) return undefined;
    model.onRebuilt = () => setRebuilt((n) => n + 1);
    return () => {
      model.onRebuilt = null;
    };
  }, [model]);

  useEffect(() => {
    if (!studio || !model) return;
    const { focus, square } = wanted;
    model.show(focus);
    const usual = model.viewOf(focus);
    const view = focus === 'inside' ? clearOfButtons(usual) : usual;
    const was = last.current;
    last.current = { model, wanted, view };
    const asked = was.wanted !== wanted && (square || was.wanted?.focus !== focus);
    // A key or a reader may have gone to another side of the phone.
    const moved = was.view && was.view.yaw !== view.yaw;
    if (asked || moved || was.model !== model) studio.look(wanted.view ?? view);
    else if (JSON.stringify(was.view) !== JSON.stringify(view)) {
      // The same part has changed size or place. The player's own angle is kept.
      const { distance, x, y, aspect } = view;
      studio.look({ distance, x, y, aspect });
    }
    bareScreen(isEdgeOn(view), studio.stage);
    studio.invalidate();
    // The design is here so that an undo or a remedy that resizes the phone is followed too.
  }, [studio, model, wanted, design, rebuilt]);
  useEffect(() => {
    if (!studio) return undefined;
    return () => bareScreen(false, studio.stage);
  }, [studio]);

  const { focus } = wanted;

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
