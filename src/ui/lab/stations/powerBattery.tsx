import { drinkersOf, limits } from '../../../design/engineering';
import { factsOf } from '../../design/figures';
import { ShareBar } from '../../design/pictures/parts';
import { measure } from '../../kit';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import type { StationProps } from '../station';
import { Days } from './powerDays';
import { largestBattery } from './powerSums';

export function BatteryPage({ design, edit, expert }: StationProps) {
  const { name } = design;
  const facts = factsOf(design);
  const { space } = facts;
  const drinkers = drinkersOf(facts);
  const block = space.lines.find((l) => l.id === 'battery')?.volume ?? 0;
  const most = largestBattery(facts);
  return (
    <>
      <Dial
        label="Battery"
        dial="battery"
        design={design}
        edit={edit}
        note={`Changed the battery of ${name}`}
        value={design.inside.battery}
        {...limits.battery}
        most={{
          value: most,
          why:
            facts.batteryRoom < limits.battery.min
              ? 'This body has no room for a battery. Make it larger or thicker.'
              : `This body holds ${measure(most, 1, 'mAh')}. Make it larger or thicker for more.`,
        }}
        format={(n) => measure(n, 1, 'mAh')}
      />
      <Days facts={facts} year={design.year} />
      <h3>What drinks it</h3>
      <ShareBar
        label="What drinks the battery"
        portions={drinkers.map((d) => ({
          label: d.label,
          amount: d.watts,
          note: `${Math.round(d.share * 100)}%`,
        }))}
      />
      {expert && (
        <>
          <h3>Watts in mixed use</h3>
          {drinkers.map((d) => (
            <Meter
              key={d.id}
              label={d.label}
              value={d.watts}
              max={1.4}
              text={measure(d.watts, 0.01, 'W')}
            />
          ))}
          <Meter
            label="Space it takes"
            value={block}
            max={space.total}
            text={measure(block, 0.1, 'cm³')}
          />
        </>
      )}
    </>
  );
}
