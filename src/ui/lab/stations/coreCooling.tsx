import { useMemo } from 'react';
import { catalog, pricedIn } from '../../../design/catalog';
import type { Cooling } from '../../../design/catalog/types';
import { limits } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { verdict, verdicts } from '../../design/pictures/parts';
import { useUnits } from '../../design/units';
import { inline } from '../../design/words';
import { measure, PeekContext } from '../../kit';
import { Family } from '../Family';
import { Meter } from '../Meter';
import { HeatPicture } from '../pictures/coreHeat';
import type { StationProps } from '../station';
import { degrees } from './coreSums';
import { useTrial } from './coreTrial';

const percent = (n: number) => `${Math.round(n * 100)}%`;
const fitted = (o: Cooling) => patch('inside', { cooling: o.id });

export function CoolingPage({ design, edit, look, expert }: StationProps) {
  const { body, inside, name, year } = design;
  const { weight, thick } = useUnits();
  const trial = useTrial(design, edit);
  const options = useMemo(
    () => pricedIn(catalog.coolings, year).toSorted((a, b) => b.watts - a.watts),
    [year],
  );
  const [heat, rules] = useMemo(
    () => [
      new Map(options.map((o) => [o.id, factsOf(fitted(o)(design)).heat])),
      verdicts(options, (o) => verdict(design, fitted(o), (d) => d.inside.cooling)),
    ],
    [design, options],
  );
  const choose = (o: Cooling) => {
    trial.edit(fitted(o), 'inside.cooling', `Changed the cooling of ${name}: ${inline(o.name)}`);
    look('inside');
  };
  return (
    <PeekContext value={trial.peek}>
      <Balance design={trial.shown} />
      <div className="in-order">
        <Family
          label="Cooling"
          options={options}
          value={inside.cooling}
          year={year}
          onPick={choose}
          disabled={(o) => rules.get(o.id)!.blocked}
          trouble={(o) => rules.get(o.id)!.tag}
          facts={(o) => [
            `Keeps ${percent(heat.get(o.id)!.held)} of the speed`,
            ...(o.weight ? [`+${weight(o.weight)}`] : []),
            ...(o.thickness ? [`+${thick(o.thickness)}`] : []),
          ]}
          fill
          picture={(o) => <HeatPicture cooling={o} skin={heat.get(o.id)!.skin} body={body} />}
        />
      </div>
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
          Sheds <b className="figure">{measure(carry, 0.1, 'W')}</b>
        </span>
      </div>
      <i>
        <i style={{ width: percent(Math.min(load, carry) / most) }} />
        <i className="core-spill" style={{ width: percent(Math.max(0, load - carry) / most) }} />
        <b style={{ left: percent(carry / most) }} />
      </i>
      <figcaption>
        {over ? (
          <>
            In a long game it settles at <strong>{percent(heat.held)} of its speed</strong>, with
            the back at {degrees(heat.skin)}.
          </>
        ) : (
          <>
            It sheds all it makes: <strong>full speed</strong> for as long as you play, with the
            back at {degrees(heat.skin)}.
          </>
        )}
      </figcaption>
    </figure>
  );
}

/** Other ways to shed more, each worked out on this phone. */
const HELP: [label: string, change: (d: PhoneDesign) => PhoneDesign][] = [
  ['An aluminium back', patch('back', { material: 'aluminium' })],
  ['An aluminium frame', patch('frame', { material: 'aluminium' })],
  [
    'A body 1 mm thicker',
    (d) => patch('body', { thickness: Math.min(limits.thickness.max, d.body.thickness + 1) })(d),
  ],
  [
    'A body 5 mm wider',
    (d) => patch('body', { width: Math.min(limits.width.max, d.body.width + 5) })(d),
  ],
];

function Help({ design }: { design: PhoneDesign }) {
  const { carry } = factsOf(design);
  const rows = HELP.map(([label, change]) => ({
    label,
    by: factsOf(change(design)).carry - carry,
  })).filter((r) => r.by > 0.005);
  return (
    <>
      <h3>What else would shed heat</h3>
      {rows.map(({ label, by }) => (
        <Meter key={label} label={label} value={by} max={1.5} text={`+${measure(by, 0.01, 'W')}`} />
      ))}
    </>
  );
}
