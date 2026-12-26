import { useMemo } from 'react';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { figuresOf } from '../design/figures';
import { money, type Stat, StatStrip } from '../kit';
import { boxFacts, showSize, showVolume, showWeight } from './facts';

const things = (n: number) => `${n} ${n === 1 ? 'thing' : 'things'}`;

/** What the box costs, weighs and measures, set on the backdrop. */
export function BoxStats({ design }: { design: PhoneDesign }) {
  const units = useGame((s) => s.settings.units);
  const facts = useMemo(() => boxFacts(design, figuresOf(design)), [design]);
  const { w, h, d } = facts.size;
  const volume = Math.round(w * h * d);
  const stats: Stat[] = [
    { id: 'cost', label: 'Box cost', value: facts.cost, format: money, better: 'less' },
    {
      id: 'weight',
      label: 'Packed',
      value: Math.round(facts.weight),
      format: (g) => showWeight(g, units),
      better: 'less',
    },
    {
      id: 'size',
      label: 'Size',
      value: volume,
      // The sides are what matter; a change is easier to read as one figure.
      format: (n) => (n === volume ? showSize(facts.size, units) : showVolume(n, units)),
      better: 'less',
    },
    { id: 'count', label: 'Contents', value: facts.count, format: things },
  ];
  return (
    <div className="design-stats">
      <StatStrip label="The box in figures" stats={stats} />
    </div>
  );
}
