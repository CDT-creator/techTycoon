import { useEffect } from 'react';
import type { Bug, Measured } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { useStagePhone } from '../useStagePhone';
import { LETS_GO } from './instruments';
import type { LabPage } from './labPages';
import { TAKES } from './labPages';
import { partOf } from './partOf';

/** What each measurement is about. */
const SEEN: Record<Measured['id'], Focus> = {
  hours: 'battery',
  warm: 'chip',
  held: 'chip',
  weight: 'whole',
  drop: 'front',
};

interface Shown {
  page: LabPage;
  /** The figure that is being measured, or looked at. */
  measured: Measured['id'] | undefined;
  /** The bug that was tapped. */
  bug: Bug | null;
}

const focusOn = ({ page, measured, bug }: Shown): Focus => {
  if (page === 'sheet') return measured ? SEEN[measured] : 'whole';
  if (page === 'bugs') return bug ? partOf(bug) : 'whole';
  return page === 'try' ? 'lying' : 'whole';
};

/** The phone in the test lab: it shows whatever the page is about, falls when it is dropped, and lies down to be tried. */
export function useLabStage(design: PhoneDesign, shown: Shown) {
  const { model, turnTo, drop, lies } = useStagePhone(design, 'whole');
  const looking = focusOn(shown);
  useEffect(() => {
    turnTo(looking);
    lies(looking === 'lying');
  }, [turnTo, lies, looking]);
  const falls = shown.page === 'sheet' && shown.measured === 'drop';
  useEffect(() => {
    if (falls) drop((TAKES.drop / 1000) * LETS_GO);
  }, [falls, drop]);
  return model;
}
