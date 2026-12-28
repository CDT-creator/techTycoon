import { useEffect, useMemo, useState } from 'react';
import { Group, type Material, Mesh, type Object3D } from 'three';
import { type Subject, useStudio, useSubject } from '../../app/studio';
import type { PhoneModel } from '../../three/phone/model';
import type { View } from '../../three/studio';
import { calmMotion } from '../kit/shared';

/** Seconds a phone takes to turn round when it arrives. */
const TURN = 2.2;
/** The longest a slow frame may count for, so the turn is never skipped or endless. */
const LONGEST = 0.35;
/** All three angles are set, because the studio may rewrite them as another set that means the same. */
export const turned = (model: { group: Group }, angle: number) =>
  model.group.rotation.set(0, angle, 0);
const clear = (it: Object3D) =>
  it.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    (o.material as Material).dispose();
  });
const ease = (t: number) => 1 - (1 - t) ** 3;

interface Turntable {
  /** How far it turns as it arrives. */
  turn?: number;
  /** What stands with it, such as its shadow on a bench. Made once for each phone. */
  floor?: () => Object3D;
  /** Turns once more when this changes, because there is something new to see. */
  again?: string;
  /** Things that stand with it and look after themselves. Keep the list for as long as they stay. */
  beside?: readonly Subject[];
}
const NOTHING: readonly Subject[] = [];

/**
 * Shows a phone and turns it round once, back to front, as it arrives. After that it
 * is still until the player drags it. The product turns, not the camera, so a
 * drag during the turn is never fought over. True once it has come to rest.
 */
export function useTurntable(
  model: PhoneModel | null,
  view: View | null,
  { turn = Math.PI * 1.15, floor, again = '', beside = NOTHING }: Turntable = {},
): boolean {
  const { studio } = useStudio();
  const [rested, setRested] = useState<PhoneModel | null>(null);
  const subject = useMemo(() => {
    if (!model) return null;
    const group = new Group();
    group.add(model.group);
    const ground = floor?.();
    if (ground) group.add(ground);
    for (const it of beside) group.add(it.group);
    // With a floor under it there is no wall close behind for a shadow to fall on.
    group.userData.wallShadow = floor ? 0 : 1;
    // The phone asks to be drawn again when it changes. The studio only listens to what it was given.
    const redraw = () => (group.userData.redraw as (() => void) | undefined)?.();
    for (const it of [model, ...beside]) it.group.userData.redraw = redraw;
    const table = { group };
    let time = calmMotion() ? TURN - 0.001 : 0;
    let last = 0;
    turned(table, turn * (1 - ease(time / TURN)));
    return {
      group,
      ground,
      tick(dt: number) {
        // Each of them has to be asked, so that none misses a moment.
        const moving = [model, ...beside].map((it) => it.tick?.(dt)).some(Boolean);
        if (time >= TURN) return moving;
        const now = performance.now();
        time = Math.min(TURN, time + (last ? Math.min(LONGEST, (now - last) / 1000) : 0));
        last = now;
        turned(table, turn * (1 - ease(time / TURN)));
        if (time === TURN) setRested(model);
        return true;
      },
    };
    // The floor belongs to the phone, so it changes with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, turn, again, beside]);
  useSubject(subject);
  // The phone clears up after itself; what was put beside it is let go here.
  useEffect(() => () => void (subject?.ground && clear(subject.ground)), [subject]);
  // Compared by value, because a view is worked out afresh each time.
  const key = JSON.stringify(view);
  useEffect(() => {
    if (view && model) studio?.look(view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, model, key]);
  return !!model && rested === model;
}
