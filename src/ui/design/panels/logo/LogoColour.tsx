import { useCallback, useMemo } from 'react';
import type { Hex, PhoneDesign } from '../../../../design/types';
import { Colours } from '../../Colours';
import { paintNote } from '../../words';

export interface LogoPageProps {
  design: PhoneDesign;
  change(fields: Partial<PhoneDesign['brand']>, group: string, note: string): void;
}

const METALS: Hex[] = ['#d6d8db', '#50565e', '#e4d2b3', '#d6ae5e', '#dfa791', '#b9683c'];
const INKS: Hex[] = ['#ffffff', '#17181a', '#d6d8db', '#d6ae5e', '#cc1224'];

export function LogoColour({ design, change }: LogoPageProps) {
  const { name, brand, frame } = design;
  const shiny = brand.finish === 'foil' || brand.finish === 'mirror';
  // The frame's own colour comes first, for a logo that matches it.
  const suits = useMemo(() => [frame.colour, ...(shiny ? METALS : INKS)], [frame.colour, shiny]);
  const paint = useCallback(
    (colour: Hex) => change({ colour }, 'colour', paintNote('logo', name, colour)),
    [change, name],
  );
  if (brand.finish === 'engraved')
    return (
      <p className="design-lead">
        An engraved logo is cut into the back, so it takes its colour from there.
      </p>
    );
  return (
    <Colours label={shiny ? 'Metal' : 'Ink'} suits={suits} value={brand.colour} onChange={paint} />
  );
}
