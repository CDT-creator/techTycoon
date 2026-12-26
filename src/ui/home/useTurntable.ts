import { useEffect, useMemo, useState } from 'react';
import { useStudio, useSubject } from '../../app/studio';
import { calmMotion } from '../kit/shared';
import type { PhoneModel } from '../../three/phone/model';
import type { View } from '../../three/studio';

/** Seconds a phone takes to turn round when it arrives. */
const TURN = 2.2;
/** The longest a slow frame may count for, so the turn is never skipped or endless. */
const LONGEST = 0.35;
/** All three angles are set, because the studio may rewrite them as another set that means the same. */
export const turned = (model: PhoneModel, angle: number) => model.group.rotation.set(0, angle, 0);
const ease = (t: number) => 1 - (1 - t) ** 3;

/**
 * Shows a phone and turns it round once, back to front, as it arrives. After that it
 * is still until the player drags it. The product turns, not the camera, so a
 * drag during the turn is never fought over. True once it has come to rest.
 */
export function useTurntable(
  model: PhoneModel | null,
  view: View | null,
  turn = Math.PI * 1.15,
): boolean {
  const { studio } = useStudio();
  const [rested, setRested] = useState<PhoneModel | null>(null);
  const subject = useMemo(() => {
    if (!model) return null;
    let time = calmMotion() ? TURN - 0.001 : 0;
    let last = 0;
    turned(model, turn * (1 - ease(time / TURN)));
    return {
      group: model.group,
      tick(dt: number) {
        const moving = model.tick(dt);
        if (time >= TURN) return moving;
        const now = performance.now();
        time = Math.min(TURN, time + (last ? Math.min(LONGEST, (now - last) / 1000) : 0));
        last = now;
        turned(model, turn * (1 - ease(time / TURN)));
        if (time === TURN) setRested(model);
        return true;
      },
    };
  }, [model, turn]);
  useSubject(subject);
  // Compared by value, because a view is worked out afresh each time.
  const key = JSON.stringify(view);
  useEffect(() => {
    if (view && model) studio?.look(view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, model, key]);
  return !!model && rested === model;
}
