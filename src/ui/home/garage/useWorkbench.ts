import { useEffect, useMemo } from 'react';
import type { Progress } from '../../../business';
import type { Company, PhoneDesign } from '../../../design/types';
import { useStudio } from '../../../app/studio';
import { putOnScreen, type Show } from '../../../three/phone/screen';
import { paintTestCard } from '../../design/pictures/testCard';
import { usePhoneModel } from '../../usePhone';
import { floorShadow } from '../floorShadow';
import { useTurntable } from '../useTurntable';
import { benchView } from './bench';
import { useStandingBox } from './useStandingBox';

/** What a phone shows that has only just learned to light up. */
const TEST_CARD: Show = { name: 'test card', paint: paintTestCard };

/**
 * The phone under the lamp. One in development grows there from a bare frame to a phone beside its box, and
 * turns round once more whenever something has been added. True once it has come to rest.
 */
export function useWorkbench(
  design: PhoneDesign | undefined,
  company: Company | null,
  shows: Progress['shows'] | null,
): boolean {
  const { studio } = useStudio();
  const model = usePhoneModel(design);
  useEffect(() => {
    if (model) model.built = !shows || shows === 'boxed' ? 'body' : shows;
  }, [model, shows]);
  const box = useStandingBox(shows === 'boxed' ? design : undefined, company);
  const beside = useMemo(() => (box ? [box] : []), [box]);
  const rested = useTurntable(model, design ? benchView(design, shows) : null, {
    floor: design && (() => floorShadow(design.body)),
    again: `${shows}`,
    beside,
  });
  // Once it stands on the stage, or there would be nothing to paint on.
  const testing = !!model && shows === 'screen';
  useEffect(() => {
    if (!testing || !studio) return undefined;
    putOnScreen(TEST_CARD, studio.stage);
    return () => putOnScreen(null, studio.stage);
  }, [testing, studio]);
  return rested;
}
