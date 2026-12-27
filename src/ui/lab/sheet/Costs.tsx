import { type CSSProperties, useMemo } from 'react';
import type { StationId } from '../../../design/stations';
import type { PhoneDesign } from '../../../design/types';
import { LAST_YEAR } from '../../../design/years';
import { figuresOf } from '../../design/figures';
import { useUnits } from '../../design/units';
import { money } from '../../kit';
import { HelpLine } from './HelpLine';
import { helpsFor } from './helps';
import { called, capital, dollars } from './people';
import { adviceOn, MARKUP, type Pricing, pricingOf } from './price';
import type { SheetProps } from './sections';

/** Where each line of the bill is decided. The box and the assembly have no bench. */
const DECIDED_AT: Record<string, StationId> = {
  Processor: 'core',
  Screen: 'display',
  Memory: 'core',
  Storage: 'core',
  Camera: 'optics',
  Battery: 'power',
  'Body, buttons and antenna': 'materials',
  Speaker: 'features',
  'Unlocking and other extras': 'features',
  'Cooling and water seals': 'core',
  'Selwick system licence': 'software',
  'Longer support': 'software',
};

/** What one phone costs to make, part by part, and what that means for its price. */
export function Costs({ design, edit, goTo }: SheetProps) {
  const pricing = pricingOf(design);
  const lines = [...figuresOf(design).cost.lines].sort((a, b) => b.amount - a.amount);
  const most = lines[0]!.amount;
  const units = useUnits();
  const dear = pricing.verdict === 'dear';
  const [saving] = useMemo(
    () => (dear ? helpsFor('cost', design, units, 1) : []),
    [dear, design, units],
  );
  const later = useMemo(() => nextYear(design), [design]);
  return (
    <>
      <div className="flight-says">
        <h3>
          <span className="figure">{money(pricing.cost)}</span> to make one
        </h3>
        <PriceRuler pricing={pricing} design={design} />
        <p>{adviceOn(design, pricing)}</p>
        {saving && <HelpLine help={saving} {...{ design, edit }} />}
      </div>
      <ul className="flight-costs">
        {lines.map(({ label, amount }) => {
          const at = DECIDED_AT[label];
          const row = (
            <>
              <span>{label}</span>
              <b className="figure">{money(amount)}</b>
              <i style={{ width: `${(amount / most) * 100}%` }} />
            </>
          );
          return (
            <li key={label}>
              {at ? (
                <button type="button" onClick={() => goTo(at)}>
                  {row}
                </button>
              ) : (
                <div>{row}</div>
              )}
            </li>
          );
        })}
      </ul>
      {lines.map(
        ({ label, note }) =>
          note && (
            <p key={label} className="flight-note">
              {note}
            </p>
          ),
      )}
      {later >= 0.5 && (
        <p className="flight-note">
          Parts get cheaper as they age. The same phone would cost {money(later)} less to make in{' '}
          {design.year + 1}, when everybody else can have them too.
        </p>
      )}
    </>
  );
}

/** What waiting a year would save on the same parts. */
const nextYear = (design: PhoneDesign) =>
  design.year >= LAST_YEAR
    ? 0
    : figuresOf(design).cost.total - figuresOf({ ...design, year: design.year + 1 }).cost.total;

/** Two ranges on one ruler: what it should sell for, and what its buyers pay. */
function PriceRuler({ pricing, design }: { pricing: Pricing; design: PhoneDesign }) {
  const { cost, sensible, usual, room } = pricing;
  const end = Math.max(sensible[1], usual[1]) * 1.06;
  const from = Math.min(cost, usual[0]) * 0.8;
  const at = (n: number) => `${((n - from) / (end - from)) * 100}%`;
  const span = ([low, high]: readonly [number, number]) =>
    ({ '--low': at(low), '--high': at(high) }) as CSSProperties;
  /** The words begin with the range, or end with it where they would run past the margin. */
  const late = ([low]: readonly [number, number]) => (low - from) / (end - from) > 1 / 3;
  return (
    <div className="flight-price">
      {room && <i className="flight-room" style={span(room)} />}
      <Range
        label={`${MARKUP[0]} to ${MARKUP[1]} times its cost`}
        range={sensible}
        style={span(sensible)}
        late={late(sensible)}
        ours
      />
      <Range
        label={`${capital(called(design.aim))} pay`}
        range={usual}
        style={span(usual)}
        late={late(usual)}
      />
      <span className="flight-cost-pin" style={{ left: at(cost) }}>
        <i />
        <small>cost</small>
      </span>
    </div>
  );
}

interface RangeProps {
  label: string;
  range: readonly [number, number];
  style: CSSProperties;
  late: boolean;
  ours?: boolean;
}
const Range = ({ label, range, style, late, ours }: RangeProps) => (
  <div className="flight-range" style={style} data-ours={ours} data-late={late || undefined}>
    <p>
      {label}{' '}
      <b className="figure">
        {dollars(range[0])} to {dollars(range[1])}
      </b>
    </p>
    <i />
  </div>
);
