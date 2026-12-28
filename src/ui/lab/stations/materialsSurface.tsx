import { sound } from '../../../audio';
import { choices, pick, pricedIn } from '../../../design/catalog';
import type { Finish } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { materialsOf, type Part } from '../../design/paint';
import { patch } from '../../design/panel';
import { Sample } from '../../design/pictures/Photo';
import { inline, listed } from '../../design/words';
import { signed } from '../../kit';
import { Family } from '../Family';
import { Plain } from '../Plain';
import type { StationProps } from '../station';

/** How the back and the frame are finished, photographed in their own material and colour. */
export function SurfacePage(props: StationProps) {
  return (
    <>
      <Surface part="back" {...props} />
      <Surface part="frame" {...props} />
    </>
  );
}

const comfort = (d: StationProps['design']) => figuresOf(d).scores.comfort.value;

function Surface({ part, design, edit, look }: StationProps & { part: Part }) {
  const { name, year } = design;
  const { finish, colour, material: id } = design[part];
  const material = pick(materialsOf(part), id);
  const takes = (f: { id: string }) => material.finishes.includes(f.id as Finish);
  const finishes = pricedIn(choices.finish, year).filter(takes);
  const sample = (f: { id: string }) => (
    <Sample part={part} material={id} finish={f.id as Finish} colour={colour} />
  );
  const [only, second] = finishes;
  const others = choices.finish.filter((f) => !takes(f)).map((f) => f.name.toLowerCase());
  const change = (to: string) => patch(part, { finish: to as Finish });
  return (
    <section className="material-surface">
      <h3>
        {part === 'back' ? 'Back' : 'Frame'}: {inline(material.name)}
      </h3>
      {only && !second ? (
        <Plain name={only.name} picture={sample(only)}>
          {only.blurb}
        </Plain>
      ) : (
        <Family
          label={`Surface of the ${part}`}
          options={finishes}
          value={finish}
          fill
          facts={(f) => {
            const by = comfort(change(f.id)(design)) - comfort(design);
            return by ? [`${signed(by)} comfort`] : [];
          }}
          onPick={(f) => {
            sound('pick');
            edit(
              change(f.id),
              `${part}.finish`,
              `Made the ${part} of ${name} ${f.name.toLowerCase()}`,
            );
            look(part === 'back' ? 'back' : 'profile');
          }}
          picture={sample}
        />
      )}
      {others.length > 0 && (
        <p className="material-hint">
          {material.name} does not take a {listed(others, 'or')} finish.
        </p>
      )}
    </section>
  );
}
