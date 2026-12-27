import { Check } from 'lucide-react';
import { type CSSProperties, memo, useEffect, useRef } from 'react';
import type { NamedColour } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';
import { Icon, onColour } from '../../kit';
import { centreIn, groupKeys, useStable } from '../../kit/shared';
import { ChoiceButton } from './brandChoice';

/** A colour, and what is written on it. */
export const paintOf = (hex: Hex) =>
  ({ '--tile': hex, '--on-tile': onColour(hex) }) as CSSProperties;

interface SwatchesProps {
  label: string;
  colours: readonly NamedColour[];
  value: Hex;
  onPick(hex: Hex): void;
  /** How a colour looks here, if not as flat paint. */
  styleOf?(hex: Hex): CSSProperties;
}

/** Colours in one row to swipe, open at the one in use. */
export function Swatches(p: SwatchesProps) {
  const { label, colours, value, styleOf = paintOf } = p;
  const row = useRef<HTMLDivElement>(null);
  const pick = useStable(p.onPick);
  useEffect(() => {
    const used = row.current!.querySelector<HTMLElement>('[aria-checked=true]');
    if (used) centreIn(row.current!, used, false);
  }, []);
  const known = colours.some((c) => c.hex === value);
  return (
    <div
      ref={row}
      className="swatches"
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => groupKeys(e)}
    >
      {colours.map((c, i) => (
        <Swatch
          key={c.hex}
          colour={c}
          on={c.hex === value}
          first={known ? c.hex === value : i === 0}
          onPick={pick}
          styleOf={styleOf}
        />
      ))}
    </div>
  );
}

interface SwatchProps extends Required<Pick<SwatchesProps, 'onPick' | 'styleOf'>> {
  colour: NamedColour;
  on: boolean;
  /** Where the arrow keys come in. */
  first: boolean;
}

const Swatch = memo(function Swatch({ colour, on, first, ...p }: SwatchProps) {
  const { hex, name } = colour;
  return (
    <ChoiceButton
      on={on}
      aria-label={name}
      title={name}
      tabIndex={first ? 0 : -1}
      style={p.styleOf(hex)}
      onPick={() => p.onPick(hex)}
    >
      {on && <Icon of={Check} size={18} />}
    </ChoiceButton>
  );
});
