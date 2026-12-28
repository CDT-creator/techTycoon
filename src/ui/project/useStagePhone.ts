import { useCallback, useMemo, useRef } from 'react';
import { type Subject, useStudio, useSubject } from '../../app/studio';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import { useCamera } from '../design/useCamera';
import { calmMotion } from '../kit/shared';
import { usePhoneModel } from '../usePhone';
import { fallAt, LANDS } from './work/fall';

/** The phone in the light, as `design` has it, seen from where a question begins. */
export function useStagePhone(design: PhoneDesign, start: Focus) {
  const { studio } = useStudio();
  const model = usePhoneModel(design);
  /** Seconds since it was let go, below zero while it is lifted, or null while it stands. */
  const falling = useRef<number | null>(null);
  /** How far it is turned on its side, and how far it should be, in radians. */
  const side = useRef({ at: 0, goal: 0 });
  /** Centimetres it still has to go along the belt. */
  const belt = useRef(0);
  const subject = useMemo<Subject | null>(
    () =>
      model && {
        group: model.group,
        tick(dt) {
          let moving = model.tick(dt);
          if (belt.current) {
            const left = belt.current * Math.exp(-dt * 4.4);
            belt.current = left < 0.02 ? 0 : left;
            model.group.position.x = belt.current;
            moving = true;
          }
          const { at, goal } = side.current;
          if (at !== goal) {
            const next =
              Math.abs(goal - at) < 0.002 ? goal : at + (goal - at) * (1 - Math.exp(-dt * 9));
            side.current.at = next;
            model.group.rotation.z = next;
          }
          if (falling.current === null) return moving || at !== goal;
          const before = falling.current;
          falling.current += dt;
          if (before < LANDS && falling.current >= LANDS) sound('lid');
          const { up, tilt, over } = fallAt(falling.current);
          model.group.position.y = up;
          model.group.rotation.z = tilt;
          if (over) falling.current = null;
          return true;
        },
      },
    [model],
  );
  useSubject(subject);
  const lies = useCallback(
    (down: boolean) => {
      side.current.goal = down ? Math.PI / 2 : 0;
      studio?.invalidate();
    },
    [studio],
  );
  const { turnTo } = useCamera(model, design, start);
  /** Brings it in from the right, as a belt does. */
  const arrive = useCallback(() => {
    if (calmMotion()) return;
    belt.current = 26;
    studio?.invalidate();
  }, [studio]);
  /** Lifts it out of the picture and lets it fall after so many seconds, as the lab does. */
  const drop = useCallback(
    (after: number) => {
      if (calmMotion()) return;
      falling.current = -after;
      studio?.invalidate();
    },
    [studio],
  );
  return { model, turnTo, drop, lies, arrive };
}
