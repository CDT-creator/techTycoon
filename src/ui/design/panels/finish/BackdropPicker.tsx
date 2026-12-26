import { memo } from 'react';
import { catalog } from '../../../../design/catalog';
import type { Hex } from '../../../../design/types';
import { SwatchGrid } from '../../../kit';
import type { EditPhone } from '../../panel';

interface BackdropPickerProps {
  value: Hex;
  name: string;
  edit: EditPhone;
}

/** The colour of the photo set. The set itself is the preview. */
export const BackdropPicker = memo(function BackdropPicker(p: BackdropPickerProps) {
  const { value, name, edit } = p;
  return (
    <section className="design-stack">
      <p className="design-lead">The paper behind the phone, here and in its photographs.</p>
      <SwatchGrid
        label="Paper"
        colours={catalog.backdrops}
        value={value}
        onChange={(hex) => {
          const paper = catalog.backdrops.find((b) => b.hex === hex)?.name.toLowerCase();
          edit(
            (d) => ({ ...d, backdrop: hex }),
            'backdrop',
            `Photographed ${name} on ${paper ?? 'a colour of your own'}`,
          );
        }}
      />
    </section>
  );
});
