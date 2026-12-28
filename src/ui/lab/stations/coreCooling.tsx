import { useMemo } from 'react';
import { catalog, pick, pricedIn } from '../../../design/catalog';
import type { Cooling } from '../../../design/catalog/types';
import { limits } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { useVerdicts } from '../../design/pictures/parts';
import { useUnits } from '../../design/units';
import { inline } from '../../design/words';
import { measure, PeekContext, signed } from '../../kit';
import { Beside } from '../Beside';
import { Family } from '../Family';
import { Meter } from '../Meter';
import { HeatPicture } from '../pictures/coreHeat';
import type { StationProps } from '../station';
import { degrees } from './coreSums';
import { PartTag } from './coreTag';
import { useTrial } from './coreTrial';

const percent = (n: number) => `${Math.round(n * 100)}%`;
const fitted = (cooling: string) => patch('inside', { cooling });

export function CoolingPage({ design, edit, look, expert }: StationProps) {
  const { body, inside, name, year } = design;
  const units = useUnits();
  const trial = useTrial(design, edit);
  const options = useMemo(
    () => pricedIn(catalog.coolings, year).toSorted((a, b) => b.watts - a.watts),
    [year],
  );
  const heat = useMemo(
    () => new Map(options.map((o) => [o.id, factsOf(fitted(o.id)(design)).heat])),
    [design, options],
  );
  const rules = useVerdicts(design, options, fitted, (d) => d.inside.cooling);
  const used = pick(catalog.coolings, inside.cooling);
  /** The one in use says what it weighs and how thick it is, the others what they would change. */
  const bulk = (o: Cooling) => {
    const mine = o.id === used.id;
    const told = (n: number, by: number, write: (n: number) => string) =>
      write(mine ? n : by) === write(0) ? [] : [mine ? write(n) : signed(by, write)];
    return [
      ...told(o.weight, o.weight - used.weight, units.weight),
      ...told(o.thickness, o.thickness - used.thickness, units.thick),
    ];
  };
  const choose = (o: Cooling) => {
    trial.edit(fitted(o.id), 'inside.cooling', `Changed the cooling of ${name}: ${inline(o.name)}`);
    look('cooling');
  };
  return (
    <PeekContext value={trial.peek}>
      <PartTag>
        {pick(catalog.coolings, trial.shown.inside.cooling).name},{' '}
        {degrees(factsOf(trial.shown).heat.skin)}
      </PartTag>
      <Balance design={trial.shown} />
      <div className="in-order">
        <Family
          label="Cooling"
          options={options}
          value={inside.cooling}
          shelves={design}
          onPick={choose}
          disabled={(o) => rules(o).blocked}
          trouble={(o) => rules(o).tag}
          facts={(o) => [`Keeps ${percent(heat.get(o.id)!.held)} of the speed`, ...bulk(o)]}
          fill
          picture={(o) => <HeatPicture cooling={o} skin={heat.get(o.id)!.skin} body={body} />}
        />
      </div>
      <Beside
        design={trial.shown}
        title="Degrees in a long game, beside what else is on sale"
        tell={(d) => degrees(factsOf(d).heat.skin)}
        small
      />
      {expert && <Help design={design} />}
    </PeekContext>
  );
}

/** Watts made against watts shed, on one scale. What does not fit is what slows the chip. */
function Balance({ design }: { design: PhoneDesign }) {
  const { load, carry, heat } = factsOf(design);
  const most = Math.max(load, carry) * 1.12;
  const over = load > carry + 0.05;
  return (
    <figure className="core-balance" data-over={over || undefined}>
      <div>
        <span>
          Makes <b className="figure">{measure(load, 0.1, 'W')}</b>
        </span>
        <span>
          Sheds up to <b className="figure">{measure(carry, 0.1, 'W')}</b>
        </span>
      </div>
      <i>
        <i style={{ width: percent(Math.min(load, carry) / most) }} />
        <i className="core-spill" style={{ width: percent(Math.max(0, load - carry) / most) }} />
        <b style={{ left: percent(carry / most) }} />
      </i>
      {/* As long as it sheds all it makes, the figures beside the phone say so already. */}
      {over && (
        <figcaption>
          A long game settles at <strong>{percent(heat.held)} of its speed</strong>, and{' '}
          {degrees(heat.skin)}.
        </figcaption>
      )}
    </figure>
  );
}

const grown = (side: 'thickness' | 'width', by: number) => (d: PhoneDesign) =>
  patch('body', { [side]: Math.min(limits[side].max, d.body[side] + by) })(d);

/** Other ways to shed more, each worked out on this phone. */
function Help({ design }: { design: PhoneDesign }) {
  const { thick } = useUnits();
  const { carry } = factsOf(design);
  const ways: [label: string, change: (d: PhoneDesign) => PhoneDesign][] = [
    ['An aluminium back', patch('back', { material: 'aluminium' })],
    ['An aluminium frame', patch('frame', { material: 'aluminium' })],
    [`A body ${thick(1)} thicker`, grown('thickness', 1)],
    [`A body ${thick(5)} wider`, grown('width', 5)],
  ];
  const rows = ways
    .map(([label, change]) => ({
      label,
      by: factsOf(change(design)).carry - carry,
    }))
    .filter((r) => r.by > 0.005);
  return (
    <>
      <h3>What else would shed heat</h3>
      {rows.map(({ label, by }) => (
        <Meter key={label} label={label} value={by} max={1.5} text={`+${measure(by, 0.01, 'W')}`} />
      ))}
    </>
  );
}
