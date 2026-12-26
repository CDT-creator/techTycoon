import { memo } from 'react';
import { sound } from '../../../audio';
import { catalog } from '../../../design/catalog';
import type { PaperStock } from '../../../design/catalog/types';
import type { Sort } from '../../kit';
import { OptionGrid, SectionHeading } from '../../kit';
import type { BoxPanelProps } from '../panel';
import { PaperPhoto } from '../pictures/pictures';

const family = ({ recycled, roughness }: PaperStock) => {
  if (recycled) return 'Recycled and plant fibres';
  return roughness < 0.4 ? 'With a shine' : 'Soft and matte';
};
const sorts: Sort<PaperStock>[] = [{ id: 'smooth', label: 'Smoothest', by: (s) => s.roughness }];

/** Papers, photographed in the colour of the box. */
export const PaperPanel = memo(function PaperPanel({ design, edit, look }: BoxPanelProps) {
  const { box, name, year } = design;
  return (
    <section className="design-stack">
      <SectionHeading title="Paper and board" hint="The first thing anyone feels." />
      <OptionGrid
        label="Paper"
        options={catalog.stocks}
        value={box.stock}
        year={year}
        section={family}
        sorts={sorts}
        fill
        startAtChosen
        picture={(o) => <PaperPhoto stock={o.id} />}
        onChange={(stock, o) => {
          sound('pick');
          edit({ stock }, 'stock', `Chose ${o.name.toLowerCase()} for the ${name} box`);
          look('paper');
        }}
      />
    </section>
  );
});
