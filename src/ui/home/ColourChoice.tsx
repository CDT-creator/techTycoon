import type { MouseEvent } from 'react';
import type { Hex } from '../../design/types';
import { SwatchGrid } from '../kit';
import { reveal } from '../kit/shared';
import { companyColours } from './company';

/** The company colour. Brings the picker into view when it opens lower down the panel. */
export function ColourChoice({ value, onChange }: { value: Hex; onChange(hex: Hex): void }) {
  const show = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget;
    if (!(e.target as Element).closest('.k-swatch-any')) return;
    requestAnimationFrame(() => {
      const picker = box.querySelector<HTMLElement>('.k-picker');
      if (picker) reveal(picker);
    });
  };
  return (
    <div onClick={show}>
      <SwatchGrid
        label="Company colour"
        colours={companyColours}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
