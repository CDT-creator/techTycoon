import type { Figures } from '../../design/engineering';
import { measure, money, type Stat, StatStrip } from '../kit';
import { useUnits } from './units';
import { useMedia } from './useMedia';

interface StatsProps {
  figures: Figures;
  thickness: number;
  onOpen(): void;
}

const whole = (unit: string) => (n: number) => measure(Math.round(n), 1, unit);
const tenths = (unit: string) => (n: number) => measure(n, 0.1, unit);
/** Without the cents, where there is no room for them. */
const dollars = (n: number) => `$${Math.round(n)}`;
const formats = {
  hours: tenths('h'),
  held: whole('%'),
  score: whole(''),
};

/** The figures that move with every choice. Tapping them opens the full report. */
export function Stats({ figures: f, thickness, onOpen }: StatsProps) {
  const units = useUnits();
  const narrow = useMedia('(max-width: 380px)');
  const stats: Stat[] = [
    {
      id: 'cost',
      label: 'Cost',
      value: f.cost.total,
      format: narrow ? dollars : money,
      better: 'less',
    },
    { id: 'weight', label: 'Weight', value: f.weight, format: units.weight, better: 'less' },
    {
      id: 'hours',
      label: 'Battery',
      value: f.battery.hours,
      format: formats.hours,
      better: 'more',
    },
    { id: 'thick', label: 'Thick', value: thickness, format: units.thick, better: 'less' },
    {
      id: 'held',
      label: narrow ? 'Held' : 'Speed held',
      value: f.heat.held * 100,
      format: formats.held,
      better: 'more',
    },
    { id: 'score', label: 'Score', value: f.overall.value, format: formats.score, better: 'more' },
  ];
  return (
    <div className="design-stats">
      <StatStrip label="How it measures up" stats={stats} />
      <button type="button" aria-label="Open the report" title="Open the report" onClick={onOpen} />
    </div>
  );
}
