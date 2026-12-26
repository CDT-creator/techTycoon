import { memo, useMemo, useState } from 'react';
import { catalog } from '../../design/catalog';
import type { Hex } from '../../design/types';
import { Chip, SwatchGrid } from '../kit';
import { named } from './paint';

interface ColoursProps {
  label: string;
  /** Colours to offer first. */
  suits: readonly Hex[];
  value: Hex;
  onChange(hex: Hex): void;
}

/** Colours that suit first, then the whole chart, then anything at all. */
export const Colours = memo(function Colours({ label, suits, value, onChange }: ColoursProps) {
  const [all, setAll] = useState(false);
  const few = useMemo(() => named(suits, value), [suits, value]);
  return (
    <div className="design-colours">
      <SwatchGrid
        label={label}
        colours={all ? catalog.colours : few}
        value={value}
        onChange={onChange}
      />
      <Chip selected={all} onClick={() => setAll(!all)}>
        {all ? 'Only what suits it' : `All ${catalog.colours.length} colours`}
      </Chip>
    </div>
  );
});
