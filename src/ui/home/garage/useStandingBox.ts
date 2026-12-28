import { useEffect, useState } from 'react';
import { Group } from 'three';
import type { Subject } from '../../../app/studio';
import type { Company, PhoneDesign } from '../../../design/types';
import { BoxModel } from '../../../three/box/model';
import { boxSize } from '../../../three/box/size';

/** How far the phone stands in front of it, and before how much of its front, in centimetres. */
const BEHIND = 2.2;
const OVERLAP = 1.6;

/** The box of a phone, standing on its edge a little behind it. Null until it is there, or not wanted. */
export function useStandingBox(
  design: PhoneDesign | undefined,
  company: Company | null,
): Subject | null {
  const [subject, setSubject] = useState<Subject | null>(null);
  useEffect(() => {
    if (!design) return undefined;
    const model = new BoxModel(design, company);
    const group = new Group();
    group.add(model.group);
    const { w, h, d } = boxSize(design);
    // On the same bench as the phone, with its lid to the lamp.
    group.position.set(
      -(w / 2 + design.body.width / 20 - OVERLAP),
      h / 2 - design.body.height / 20,
      -(d / 2 + BEHIND),
    );
    group.rotation.y = 0.34;
    model.group.userData.redraw = () => (group.userData.redraw as (() => void) | undefined)?.();
    setSubject({ group, tick: (dt) => model.tick(dt) });
    return () => {
      setSubject(null);
      model.dispose();
    };
    // The box can still change until the order, and then it is made again.
  }, [design, company]);
  return subject;
}
