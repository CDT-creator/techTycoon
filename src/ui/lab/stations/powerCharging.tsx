import { catalog, choices, pick } from '../../../design/catalog';
import type { Amount } from '../../../design/catalog/types';
import { PORT_WATTS } from '../../../design/engineering';
import type { DialId } from '../../../design/market';
import { NotYet } from '../../kit';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import type { StationProps } from '../station';
import './power.css';
import { duration, halfAnHour, minutesToFill } from './powerSums';

const laterOf = (list: Amount[], year: number, what: string) =>
  list
    .filter((a) => a.year > year)
    .map((a) => ({
      id: `${what}${a.value}`,
      name: `${a.value} W ${what}`,
      year: a.year,
      blurb: a.blurb,
    }));

export function ChargingPage(props: StationProps) {
  const { name, year, details } = props.design;
  return (
    <>
      <Way
        {...props}
        dial="charge"
        label="With a cable"
        note={`Changed how fast ${name} charges`}
        list={catalog.charge}
        none="No cable"
        half="Half an hour on the cable"
        plugged={details.port !== 'none'}
        most={
          details.port === 'none'
            ? undefined
            : {
                value: PORT_WATTS[details.port],
                why: `“${pick(choices.port, details.port).name}” takes ${PORT_WATTS[details.port]} W at most.`,
              }
        }
      />
      <Way
        {...props}
        dial="wireless"
        label="Without a cable"
        note={`Changed the wireless charging of ${name}`}
        list={catalog.wireless}
        none="None"
        half="Half an hour on a pad"
        plugged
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

interface WayProps extends StationProps {
  dial: Extract<DialId, 'charge' | 'wireless'>;
  label: string;
  /** Said in the recap. */
  note: string;
  list: Amount[];
  /** What no watts at all are called. */
  none: string;
  half: string;
  /** Whether the phone has anything to plug in. */
  plugged: boolean;
  /** What its plug can carry. */
  most?: { value: number; why: string };
}

/** One way to charge: how many watts, and what half an hour of them gives. */
function Way({ design, edit, dial, label, note, list, none, half, plugged, most }: WayProps) {
  const { inside, year } = design;
  const watts = inside[dial];
  const stops = list
    .filter((a) => a.year <= year)
    .toSorted((a, b) => a.value - b.value)
    .map(({ value }) => ({ value, label: value ? `${value} W` : none }));
  const blurb = list.find((a) => a.value === watts)?.blurb;
  // A year that offers one answer has nothing to turn.
  if (stops.length < 2)
    return (
      <section>
        <h3>{label}</h3>
        <p className="power-note">
          Nobody offers it in {year}, and nobody asks. {blurb}
        </p>
      </section>
    );
  const share = plugged ? halfAnHour(inside.battery, watts) : 0;
  return (
    <>
      <Dial
        label={label}
        dial={dial}
        design={design}
        edit={edit}
        note={note}
        value={watts}
        stops={stops}
        most={most}
        format={(n) => (n ? `${n} W` : none)}
      />
      {share > 0 ? (
        <Meter
          label={half}
          value={share}
          max={1}
          text={`${Math.round(share * 100)}%`}
          note={`Full in ${duration(minutesToFill(inside.battery, watts))}. ${blurb ?? ''}`}
        />
      ) : (
        <p className="power-note">{watts ? 'There is no port to plug it into.' : blurb}</p>
      )}
    </>
  );
}
