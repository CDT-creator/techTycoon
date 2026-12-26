import { useEffect, useState } from 'react';
import type { Hex, PhoneDesign } from '../design/types';
import { useGame } from '../state/store';
import { PhoneModel } from '../three/phone/model';
import { onColour } from './kit';

/** The 3D phone for a design, kept up to date while the screen is open. */
export function usePhoneModel(design: PhoneDesign | undefined): PhoneModel | null {
  const company = useGame((s) => s.company);
  const [model, setModel] = useState<PhoneModel | null>(null);
  const id = design?.id;
  useEffect(() => {
    if (!design) return undefined;
    const m = new PhoneModel(design, company);
    setModel(m);
    return () => {
      setModel(null);
      m.dispose();
    };
    // Rebuilt from scratch only for another phone; edits go through update().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    if (model && design) model.update(design, company);
  }, [model, design, company]);
  return model;
}

/** Paints the photo set behind the product. */
export function useBackdrop(colour: Hex) {
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--set', colour);
    root.setProperty('--on-set', onColour(colour));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
  }, [colour]);
}
