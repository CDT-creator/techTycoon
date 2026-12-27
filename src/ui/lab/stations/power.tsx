import { sound } from '../../../audio';
import { choices } from '../../../design/catalog';
import { PORT_WATTS } from '../../../design/engineering';
import type { Port } from '../../../design/types';
import { EdgePicture, useVerdicts } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { Family } from '../Family';
import type { Station, StationProps } from '../station';
import { BatteryPage } from './powerBattery';
import { ChargingPage } from './powerCharging';
import { withPort } from './powerSums';

const plugged = (id: string) => withPort(id as Port);

function PortPage({ design, edit, look }: StationProps) {
  const { name, year } = design;
  /** What the plug of a port lets through, and what that means for this phone. */
  const carries = (port: Port) => {
    const most = PORT_WATTS[port];
    if (!most) return [];
    const less = withPort(port)(design).inside.charge < design.inside.charge;
    return [`Up to ${most} W`, ...(less ? [`Charging drops from ${design.inside.charge} W`] : [])];
  };
  const rules = useVerdicts(design, choices.port, plugged, (d) => d.details.port);
  return (
    <Family
      label="Charging port"
      options={choices.port}
      value={design.details.port}
      year={year}
      disabled={(o) => rules(o).blocked}
      onPick={(o) => {
        sound('pick');
        edit(plugged(o.id), 'details.port', `Gave ${name} ${inline(o.name)}`);
        look('bottom');
      }}
      fill
      facts={(o) => carries(o.id as Port)}
      trouble={(o) => rules(o).tag}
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
  simple: 'inside',
  pages: [
    { id: 'battery', label: 'Battery', focus: 'inside', Page: BatteryPage },
    { id: 'charging', label: 'Charging', focus: 'bottom', Page: ChargingPage },
    { id: 'port', label: 'Port', focus: 'bottom', Page: PortPage },
  ],
};
