import { useEffect, useState } from 'react';
import type { Company, PhoneDesign } from '../../design/types';
import { BoxModel } from '../../three/box/model';

/** The 3D box for a design, kept up to date while the screen is open. */
export function useBoxModel(design: PhoneDesign, company: Company | null): BoxModel | null {
  const [model, setModel] = useState<BoxModel | null>(null);
  useEffect(() => {
    const m = new BoxModel(design, company);
    setModel(m);
    return () => {
      setModel(null);
      m.dispose();
    };
    // Rebuilt from scratch only for another phone; edits go through update().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design.id]);
  useEffect(() => model?.update(design, company), [model, design, company]);
  return model;
}
