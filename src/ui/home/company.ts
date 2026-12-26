import { useEffect, useState } from 'react';
import { catalog } from '../../design/catalog';
import type { NamedColour } from '../../design/catalog/types';
import type { Company, PhoneDesign } from '../../design/types';
import { PhoneModel } from '../../three/phone/model';
import { contrast } from '../kit';
import { blankPhone, LAST_YEAR } from './blank';

const named = (...names: string[]): NamedColour[] =>
  names.map((name) => [...catalog.backdrops, ...catalog.colours].find((c) => c.name === name)!);

/** Strong colours that work as a brand and as a backdrop, round the wheel and then the quiet ones. */
export const companyColours = named(
  'Ember',
  'Tomato',
  'Claret',
  'Flamingo',
  'Raspberry',
  'Lilac',
  'Violet',
  'Royal blue',
  'Deep navy',
  'Summer sky',
  'Swimming pool',
  'Spearmint',
  'Snooker green',
  'Lime zest',
  'Lichen',
  'Marigold',
  'Wet sand',
  'Chestnut',
  'Studio white',
  'Blackout',
);

/** The least contrast at which a printed logo stands out from the back. */
const CLEAR = 2.4;

/** A plain phone that shows off a company: its mark on the back, in front of its colour. */
export function companyPhone(company: Company): PhoneDesign {
  const pale = contrast(company.colour, '#f4f2ee') < CLEAR;
  const [body, metal] = pale
    ? (['#2b2c30', '#50565e'] as const)
    : (['#f4f2ee', '#d6d8db'] as const);
  const blank = blankPhone(LAST_YEAR);
  return {
    ...blank,
    id: 'company',
    backdrop: company.colour,
    frame: { ...blank.frame, colour: metal },
    back: { ...blank.back, colour: body },
    camera: { ...blank.camera, colour: body, ring: metal },
    details: { ...blank.details, keyColour: metal },
    brand: {
      ...blank.brand,
      place: 'centre',
      size: 1.5,
      wordmark: true,
      finish: 'print',
      colour: company.colour,
      smallPrint: company.founder && `Designed by ${company.founder}`,
    },
  };
}

/** A live 3D phone for a company that may not be founded yet. */
export function useCompanyPhone(company: Company): PhoneModel | null {
  const [model, setModel] = useState<PhoneModel | null>(null);
  useEffect(() => {
    const m = new PhoneModel(companyPhone(company), company);
    setModel(m);
    return () => {
      setModel(null);
      m.dispose();
    };
    // Made once; every change after that goes through update().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { founder, name, logo, colour } = company;
  useEffect(() => {
    const now = { founder, name, logo, colour };
    model?.update(companyPhone(now), now);
  }, [model, founder, name, logo, colour]);
  return model;
}
