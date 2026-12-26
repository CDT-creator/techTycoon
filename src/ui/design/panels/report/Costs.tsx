import { type CSSProperties, memo } from 'react';
import type { Figures } from '../../../../design/engineering';
import { money, SectionHeading } from '../../../kit';
import type { SectionId } from '../../sectionIds';

/** Where each part of the cost is decided. */
const DECIDED_IN: Record<string, SectionId> = {
  Chip: 'inside',
  'Memory and storage': 'inside',
  Screen: 'screen',
  Cameras: 'cameras',
  'Battery and charging': 'inside',
  'Frame and back': 'finish',
  Radio: 'inside',
  'Sound, sensors and keys': 'details',
  'Cooling and water seals': 'inside',
  'Assembly and logo': 'logo',
};

interface CostsProps {
  cost: Figures['cost'];
  open(section: SectionId): void;
}

/** What one phone costs to make, dearest part first. Each line leads to where it is chosen. */
export const Costs = memo(function Costs({ cost, open }: CostsProps) {
  const lines = [...cost.lines].sort((a, b) => b.amount - a.amount);
  const most = Math.max(lines[0]?.amount ?? 0, 0.01);
  return (
    <section className="design-stack">
      <SectionHeading
        title="Cost"
        hint="To make one phone, with its box."
        action={<strong className="design-total figure">{money(cost.total)}</strong>}
      />
      <ul className="design-costs">
        {lines.map(({ label, amount }) => {
          const section = DECIDED_IN[label];
          const row = (
            <>
              <span>{label}</span>
              <b className="figure">{money(amount)}</b>
              <i style={{ '--at': amount / most } as CSSProperties} />
            </>
          );
          return (
            <li key={label}>
              {section ? (
                <button type="button" onClick={() => open(section)}>
                  {row}
                </button>
              ) : (
                <div>{row}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
});
