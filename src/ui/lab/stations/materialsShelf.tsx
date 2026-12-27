import { useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { pricedIn } from '../../../design/catalog';
import type { Material } from '../../../design/catalog/types';
import { materialsOf, type Part, remake } from '../../design/paint';
import { ShelfSample } from '../../design/pictures/Photo';
import { verdict, verdicts } from '../../design/pictures/verdicts';
import { inline, withArticle } from '../../design/words';
import { NotYet, OptionGrid, RestingContext } from '../../kit';
import { groupKeys } from '../../kit/shared';
import type { StationProps } from '../station';
import { useOutcomes } from '../useOutcomes';
import { MaterialFacts } from './materialsFacts';
import { drawersOf, type KindId, kindOf } from './materialsKinds';

const VIEW = { back: 'back', frame: 'profile' } as const;

/** A cupboard of samples for one part: a drawer for each kind, a label, and what lies in the drawer. */
export function Shelf({ part, design, edit, look, expert }: StationProps & { part: Part }) {
  const { name, year } = design;
  const inUse = design[part].material;
  const all = pricedIn(materialsOf(part), year);
  const used = all.find((m) => m.id === inUse) ?? all[0]!;
  const drawers = useMemo(() => drawersOf(all, year, inUse), [all, year, inUse]);
  const [kind, setKind] = useState<KindId>(() => kindOf(used));
  const [resting, setResting] = useState<string | null>(null);
  const open = drawers.find((d) => d.id === kind) ?? drawers[0]!;
  const rules = useMemo(
    () =>
      verdicts(open.materials, (m) => verdict(design, remake(part, m.id), (d) => d[part].material)),
    [open, design, part],
  );
  // Every sample wears what this phone would wear if it were made of it.
  const sample = (m: Material) => (
    <ShelfSample part={part} material={m.id} colour={remake(part, m.id)(design)[part].colour} />
  );
  const about = all.find((m) => m.id === resting) ?? used;
  const pick = (m: Material) => {
    sound('pick');
    edit(
      remake(part, m.id),
      `${part}.material`,
      `Gave ${name} ${withArticle(inline(m.name))} ${part}`,
    );
    look(VIEW[part]);
  };
  const { differences } = useOutcomes(open.materials, inUse, year, pick);
  return (
    <div className="materials">
      <div
        className="material-kinds"
        role="tablist"
        aria-label={`Kinds of material for the ${part}`}
        onKeyDown={(e) => groupKeys(e)}
      >
        {drawers.map((d) => {
          // The drawer wears the one in use, so the way back to it is plain to see.
          const face = d.materials.find((m) => m.id === inUse) ?? d.materials[0]!;
          return (
            <button
              key={d.id}
              type="button"
              role="tab"
              data-item
              aria-selected={d === open}
              data-used={face.id === inUse || undefined}
              tabIndex={d === open ? 0 : -1}
              onClick={() => {
                sound('tap');
                setKind(d.id);
              }}
            >
              {sample(face)}
              <span>{d.label}</span>
            </button>
          );
        })}
      </div>
      <MaterialFacts
        material={about}
        part={part}
        design={design}
        expert={expert}
        resting={about !== used}
        worry={rules.get(about.id)?.blocked ?? rules.get(about.id)?.tag}
      />
      <RestingContext value={setResting}>
        <OptionGrid
          key={open.id}
          label={`${open.label} for the ${part}`}
          options={open.materials}
          value={inUse}
          variant="compact"
          quiet
          fill
          disabled={(m) => rules.get(m.id)?.blocked}
          picture={sample}
          differences={differences}
          onChange={(_, m) => pick(m)}
        />
      </RestingContext>
      <NotYet items={all.filter((m) => m.year > year && m.id !== inUse)} />
    </div>
  );
}
