import { useMemo } from 'react';
import type { StationId } from '../../../design/stations';
import { inSentence, Swatches } from '../../device/SpecSheet';
import { type SpecGroup, specSheet } from '../../device/spec';
import { useGame } from '../../../state/store';
import { objects } from '../objects';
import type { SheetProps } from './sections';

/** Where each group of the specification is decided. The box has a table of its own. */
const DECIDED_AT: Partial<Record<SpecGroup['id'], StationId>> = {
  screen: 'display',
  body: 'drawing',
  chip: 'core',
  camera: 'optics',
  battery: 'power',
  materials: 'materials',
  extras: 'features',
};

/** Shorter than on a product page, where a heading has the width to itself. */
const TITLES: Partial<Record<SpecGroup['id'], string>> = {
  body: 'Size',
  chip: 'Chip',
  battery: 'Battery',
  materials: 'Materials',
  extras: 'Features',
};

/** The whole specification, as it will be printed. A heading leads to its bench. */
export function Spec({ design, goTo }: SheetProps) {
  const units = useGame((s) => s.settings.units);
  const groups = useMemo(() => specSheet(design, units), [design, units]);
  const { support } = design.software;
  return (
    <div className="flight-spec">
      {groups
        .filter((g) => g.id !== 'cost')
        .map((g) => (
          <Group key={g.id} group={g} goTo={goTo} />
        ))}
      <section>
        <Heading title="System" station="software" goTo={goTo} />
        <dl>
          <div>
            <dt>System</dt>
            <dd>Selwick, under licence</dd>
          </div>
          <div>
            <dt>Updates promised for</dt>
            <dd>{support === 1 ? '1 year' : `${support} years`}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

function Heading({
  title,
  station,
  goTo,
}: {
  title: string;
  station?: StationId;
  goTo: SheetProps['goTo'];
}) {
  if (!station) return <h3>{title}</h3>;
  return (
    <h3>
      <button type="button" onClick={() => goTo(station)}>
        <img src={objects[station]} alt="" />
        {title}
      </button>
    </h3>
  );
}

function Group({ group, goTo }: { group: SpecGroup; goTo: SheetProps['goTo'] }) {
  const { id, title, headline, rows } = group;
  const without = rows.filter((r) => r.absent && !r.unheard);
  return (
    <section>
      <Heading title={TITLES[id] ?? title} station={DECIDED_AT[id]} goTo={goTo} />
      {headline.length > 0 && (
        <p className="flight-heads">
          {headline.map((h) => (
            <span key={h.label}>
              <b className="figure">{h.value}</b>
              <small>{h.label}</small>
            </span>
          ))}
        </p>
      )}
      <dl>
        {rows
          .filter((r) => !r.absent && (!r.told || r.colours))
          .map((r) => (
            <div key={r.id}>
              <dt>{r.label}</dt>
              <dd>
                <Swatches colours={r.colours} />
                {r.value}
              </dd>
            </div>
          ))}
        {without.length > 0 && (
          <div>
            <dt>Does without</dt>
            <dd>{without.map((r) => inSentence(r.label)).join(', ')}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
