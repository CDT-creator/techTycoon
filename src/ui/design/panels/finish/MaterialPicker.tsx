import { memo } from 'react';
import { sound } from '../../../../audio';
import type { Material } from '../../../../design/catalog/types';
import { OptionGrid, type Sort } from '../../../kit';
import { familyOf, materialsOf, type Part, remake, showColour } from '../../paint';
import type { PanelProps } from '../../panel';
import { Sample } from '../../pictures/Photo';
import { inline, withArticle } from '../../words';

interface MaterialPickerProps extends Pick<PanelProps, 'edit' | 'look'> {
  part: Part;
  material: string;
  year: number;
  name: string;
}

const sorts: Sort<Material>[] = [
  { id: 'feel', label: 'Nicest to hold', by: (m) => m.feel, descending: true },
  { id: 'tough', label: 'Toughest', by: (m) => m.toughness, descending: true },
  { id: 'light', label: 'Lightest', by: (m) => m.density },
  { id: 'radio', label: 'Best for signal', by: (m) => m.radio, descending: true },
  { id: 'heat', label: 'Spreads heat best', by: (m) => m.heat, descending: true },
];

/** Materials by family, each shown as a photographed piece in a colour that suits it. */
export const MaterialPicker = memo(function MaterialPicker(p: MaterialPickerProps) {
  const { part, material, year, name, edit, look } = p;
  return (
    <OptionGrid
      label={`Material of the ${part}`}
      options={materialsOf(part)}
      value={material}
      year={year}
      section={familyOf}
      sorts={sorts}
      startAtChosen
      fill
      picture={(m) => (
        <Sample part={part} material={m.id} finish={m.finishes[0]!} colour={showColour(m)} />
      )}
      onChange={(id, m) => {
        sound('pick');
        const note = `Gave ${name} ${withArticle(inline(m.name))} ${part}`;
        edit(remake(part, id), `${part}.material`, note);
        look(part === 'back' ? 'back' : 'profile');
      }}
    />
  );
});
