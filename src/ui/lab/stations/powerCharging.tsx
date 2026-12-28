import { catalog, choices, pick } from '../../../design/catalog';
import type { Amount } from '../../../design/catalog/types';
import { isOut } from '../../../design/days';
import { duration, minutesToFill, PORT_WATTS } from '../../../design/engineering';
import type { DialId } from '../../../design/market';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import type { StationProps } from '../station';
import './power.css';
import { mayGoWithoutCable } from './offers';
import { PortFamily } from './powerPort';
import { halfAnHour } from './powerSums';

export function ChargingPage(props: StationProps) {
  const { name, details } = props.design;
  const pads = mayGoWithoutCable(props.design);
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
                why: `“${pick(choices.port, details.port).name}”: ${PORT_WATTS[details.port]} W at most.`,
              }
        }
      />
      {pads ? (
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
      ) : (
        <>
          <h3>The plug</h3>
          <PortFamily {...props} />
        </>
      )}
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
  const { inside } = design;
  const watts = inside[dial];
  const stops = list
    .filter((a) => isOut(a, design))
    .toSorted((a, b) => a.value - b.value)
    .map(({ value }) => ({ value, label: value ? `${value} W` : none }));
  const blurb = list.find((a) => a.value === watts)?.blurb;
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
