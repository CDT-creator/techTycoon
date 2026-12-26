import { memo, useCallback, useMemo } from 'react';
import { sound } from '../../../../audio';
import { choices, pick } from '../../../../design/catalog';
import type { Finish, Hex } from '../../../../design/types';
import { OptionGrid, SectionHeading } from '../../../kit';
import { Colours } from '../../Colours';
import { materialsOf, paint, type Part } from '../../paint';
import { type PanelProps, patch } from '../../panel';
import { Sample } from '../../pictures/Photo';
import { paintNote } from '../../words';

interface ColourPageProps extends Pick<PanelProps, 'edit' | 'look'> {
  part: Part;
  paint: { material: string; finish: Finish; colour: Hex };
  name: string;
}

/** Colour and surface of one part, with only the finishes its material can take. */
export const ColourPage = memo(function ColourPage(p: ColourPageProps) {
  const { part, name, edit, look } = p;
  const { material: id, finish, colour } = p.paint;
  const material = pick(materialsOf(part), id);
  const finishes = useMemo(
    () => choices.finish.filter((f) => material.finishes.includes(f.id as Finish)),
    [material],
  );
  const view = part === 'back' ? 'back' : 'profile';
  const recolour = useCallback(
    (hex: Hex) => {
      edit(paint(part, hex), `${part}.colour`, paintNote(part, name, hex));
      look(view);
    },
    [edit, look, part, name, view],
  );
  return (
    <>
      <section className="design-stack">
        <Colours
          key={id}
          label={`${material.name} in`}
          suits={material.colours}
          value={colour}
          onChange={recolour}
        />
      </section>
      <section className="design-stack">
        <SectionHeading title="Surface" />
        {finishes.length > 1 ? (
          <OptionGrid
            label={`Surface of the ${part}`}
            options={finishes}
            value={finish}
            variant="compact"
            fill
            onChange={(to, option) => {
              sound('pick');
              edit(
                patch(part, { finish: to as Finish }),
                `${part}.finish`,
                `Made the ${part} of ${name} ${option.name.toLowerCase()}`,
              );
              look(view);
            }}
            picture={(f) => (
              <Sample part={part} material={id} finish={f.id as Finish} colour={colour} />
            )}
          />
        ) : (
          <p className="design-lead">
            {material.name} only comes {finishes[0]?.name.toLowerCase()}.
          </p>
        )}
      </section>
    </>
  );
});
