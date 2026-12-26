import { type CSSProperties, memo, useMemo } from 'react';
import { catalog, pick } from '../../../design/catalog';
import type { BoxDesign, Hex, PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { SwatchGrid } from '../../kit';
import type { EditBox } from '../panel';
import { printedOn } from '../pictures/paper';
import { swatches } from '../swatches';

type ColourField = 'colour' | 'accent' | 'inside' | 'trayColour';

interface ColourChoiceProps {
  label: string;
  field: ColourField;
  value: Hex;
  range: 'card' | 'ink';
  /** Papers with a colour of their own change what is printed on them. */
  stock?: string;
  phone: Pick<PhoneDesign, 'name' | 'back' | 'frame'>;
  edit: EditBox;
  /** Called with every change, to bring what it colours into view. */
  onLook(): void;
}

/** A colour for one part of the box, and how it really comes out on the chosen paper. */
export const ColourChoice = memo(function ColourChoice(p: ColourChoiceProps) {
  const { label, field, value, range, phone, edit } = p;
  const company = useGame((s) => s.company);
  const colours = useMemo(() => swatches(range, phone, company), [range, phone, company]);
  const paper = p.stock ? pick(catalog.stocks, p.stock) : null;
  const printed = paper ? printedOn(value, paper.id) : value;
  return (
    <div className="design-stack">
      <SwatchGrid
        label={label}
        colours={colours}
        value={value}
        onChange={(hex) => {
          edit(
            { [field]: hex } as Partial<BoxDesign>,
            field,
            `Changed the colours of the ${phone.name} box`,
          );
          p.onLook();
        }}
      />
      {paper && printed !== value && (
        <p className="box-printed">
          <i style={{ '--from': value, '--to': printed } as CSSProperties} />
          {paper.name} has a colour of its own, so this ink dries a little differently.
        </p>
      )}
    </div>
  );
});
