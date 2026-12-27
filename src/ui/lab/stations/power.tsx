import { useMemo } from 'react';
import { sound } from '../../../audio';
import { catalog, choices } from '../../../design/catalog';
import { limits } from '../../../design/engineering';
import type { PhoneDesign, Port } from '../../../design/types';
import { factsOf } from '../../design/figures';
import { patch } from '../../design/panel';
import {
  EdgePicture,
  type Portion,
  ShareBar,
  verdict,
  verdicts,
} from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { measure, NotYet } from '../../kit';
import { Dial, type DialStop } from '../Dial';
import { Family } from '../Family';
import { Meter } from '../Meter';
import type { Station, StationProps } from '../station';
import { halfAnHour, largestBattery, minutesToFill } from './powerSums';

const percent = (n: number) => `${Math.round(n * 100)}%`;

function BatteryPage({ design, edit, expert }: StationProps) {
  const { name } = design;
  const facts = factsOf(design);
  const { drains, space } = facts;
  const watts = drains.screen + drains.chip + drains.radio;
  const uses: Portion[] = [
    { label: 'Screen', amount: drains.screen, note: percent(drains.screen / watts) },
    { label: 'Chip', amount: drains.chip, note: percent(drains.chip / watts) },
    { label: 'Radio', amount: drains.radio, note: percent(drains.radio / watts) },
  ];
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
          why: `This body holds ${measure(most, 1, 'mAh')}. Make it larger or thicker for more.`,
        }}
        format={(n) => measure(n, 1, 'mAh')}
      />
      <Day hours={facts.hours} usual={facts.usual.hours} year={design.year} />
      <h3>What drinks it</h3>
      <ShareBar label="What drinks the battery" portions={uses} total={watts} />
      {expert && (
        <>
          <h3>Watts in mixed use</h3>
          <Meter
            label="Screen"
            value={drains.screen}
            max={1.4}
            text={measure(drains.screen, 0.01, 'W')}
          />
          <Meter
            label="Chip"
            value={drains.chip}
            max={1.4}
            text={measure(drains.chip, 0.01, 'W')}
          />
          <Meter
            label="Radio"
            value={drains.radio}
            max={1.4}
            text={measure(drains.radio, 0.01, 'W')}
          />
          <Meter
            label="Space it takes"
            value={space.lines.find((l) => l.id === 'battery')?.volume ?? 0}
            max={space.total}
            text={measure(space.lines.find((l) => l.id === 'battery')?.volume ?? 0, 0.1, 'cm³')}
          />
        </>
      )}
    </>
  );
}

/** A day from seven in the morning, and how far through it the battery gets. */
function Day({ hours, usual, year }: { hours: number; usual: number; year: number }) {
  const clock = (n: number) => {
    const at = (7 + n) % 24;
    const h = Math.floor(at);
    return `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;
  };
  const span = 24;
  return (
    <figure className="lab-day">
      <div
        style={
          { '--gone': Math.min(1, hours / span), '--usual': usual / span } as React.CSSProperties
        }
      >
        <i />
        <b />
      </div>
      <figcaption>
        Off the charger at 7am, it lasts until <strong>{clock(hours)}</strong>
        {hours >= span ? ' the next day' : ''}. The usual phone of {year} stops at {clock(usual)}.
      </figcaption>
    </figure>
  );
}

const stopsOf = (list: { value: number; year: number }[], year: number, none: string): DialStop[] =>
  [...list]
    .filter((a) => a.year <= year)
    .sort((a, b) => a.value - b.value)
    .map((a) => ({ value: a.value, label: a.value ? `${a.value} W` : none }));
const laterOf = (
  list: { value: number; year: number; blurb?: string }[],
  year: number,
  what: string,
) =>
  list
    .filter((a) => a.year > year)
    .map((a) => ({
      id: `${what}${a.value}`,
      name: `${a.value} W ${what}`,
      year: a.year,
      blurb: a.blurb,
    }));

const duration = (minutes: number) =>
  minutes < 100
    ? `${Math.max(5, Math.round(minutes / 5) * 5)} minutes`
    : `${(Math.round(minutes / 30) / 2).toFixed(1).replace('.0', '')} hours`;

function ChargingPage({ design, edit }: StationProps) {
  const { inside, details, name, year } = design;
  const { battery, charge, wireless } = inside;
  const cable = details.port !== 'none' && charge > 0;
  const wired = catalog.charge.find((a) => a.value === charge)?.blurb;
  const pad = catalog.wireless.find((a) => a.value === wireless)?.blurb;
  return (
    <>
      <Dial
        label="With a cable"
        dial="charge"
        design={design}
        edit={edit}
        note={`Changed how fast ${name} charges`}
        value={charge}
        stops={stopsOf(catalog.charge, year, 'No cable')}
        format={(n) => (n ? `${n} W` : 'No cable')}
      />
      <Meter
        label="Half an hour on the cable"
        value={cable ? halfAnHour(battery, charge) : 0}
        max={1}
        text={cable ? percent(halfAnHour(battery, charge)) : 'Nothing'}
        note={cable ? `Full in ${duration(minutesToFill(battery, charge))}. ${wired ?? ''}` : wired}
      />
      <Dial
        label="Without a cable"
        dial="wireless"
        design={design}
        edit={edit}
        note={`Changed the wireless charging of ${name}`}
        value={wireless}
        stops={stopsOf(catalog.wireless, year, 'None')}
        format={(n) => (n ? `${n} W` : 'None')}
      />
      <Meter
        label="Half an hour on a pad"
        value={halfAnHour(battery, wireless)}
        max={1}
        text={wireless ? percent(halfAnHour(battery, wireless)) : 'Nothing'}
        note={
          wireless ? `Full in ${duration(minutesToFill(battery, wireless))}. ${pad ?? ''}` : pad
        }
      />
      <NotYet
        items={[
          ...laterOf(catalog.charge, year, 'cable'),
          ...laterOf(catalog.wireless, year, 'pad'),
        ]}
      />
    </>
  );
}

function PortPage({ design, edit, look }: StationProps) {
  const { name, year } = design;
  const rules = useMemo(
    () =>
      verdicts(choices.port, (o) =>
        verdict(
          design,
          patch('details', { port: o.id as Port }),
          (d: PhoneDesign) => d.details.port,
        ),
      ),
    [design],
  );
  return (
    <Family
      label="Charging port"
      options={choices.port}
      value={design.details.port}
      year={year}
      disabled={(o) => rules.get(o.id)!.blocked}
      onPick={(o) => {
        sound('pick');
        edit(
          patch('details', { port: o.id as Port }),
          'details.port',
          `Gave ${name} ${inline(o.name)}`,
        );
        look('bottom');
      }}
      fill
      trouble={(o) => rules.get(o.id)!.tag}
      picture={(o) => (
        <EdgePicture
          body={design.body}
          display={design.display}
          details={design.details}
          inside={design.inside}
          frame={design.frame.colour}
          back={design.back.colour}
          side="bottom"
          span={25}
          port={o.id as Port}
        />
      )}
    />
  );
}

export const power: Station = {
  id: 'power',
  pages: [
    { id: 'battery', label: 'Battery', focus: 'inside', Page: BatteryPage },
    { id: 'charging', label: 'Charging', focus: 'bottom', Page: ChargingPage },
    { id: 'port', label: 'Port', focus: 'bottom', Page: PortPage },
  ],
};
