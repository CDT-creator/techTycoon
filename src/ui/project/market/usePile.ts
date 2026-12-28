import { useEffect, useState } from 'react';
import { useStudio, useSubject } from '../../../app/studio';
import type { Company, PhoneDesign } from '../../../design/types';
import { loadFont } from '../../../three/logo';
import { useBoxModel } from '../../box/useBoxModel';
import { calmMotion } from '../../kit/shared';
import { Pile } from './pile';

/** The box of the phone in the light, and the cartons of an order behind it. `most` is the end of the dial. */
export function usePile(
  design: PhoneDesign,
  company: Company | null,
  units: number,
  most: number,
): Pile | null {
  const { studio } = useStudio();
  const box = useBoxModel(design, company);
  const [pile, setPile] = useState<Pile | null>(null);
  useEffect(() => {
    if (!box) return undefined;
    let made: Pile | null = null;
    let gone = false;
    // The label is written with the typeface of the game.
    void loadFont().then(() => {
      if (gone) return;
      made = new Pile(box, design, company, most);
      setPile(made);
    });
    return () => {
      gone = true;
      setPile(null);
      made?.dispose();
    };
  }, [box, design, company, most]);
  useSubject(pile);
  useEffect(() => {
    if (pile) studio?.look(pile.view());
  }, [studio, pile]);
  useEffect(() => {
    if (!pile) return;
    pile.units = units;
    if (calmMotion()) for (let i = 0; i < 200 && pile.tick(0.1); i++);
  }, [pile, units]);
  return pile;
}
