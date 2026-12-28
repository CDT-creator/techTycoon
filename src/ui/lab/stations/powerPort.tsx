import { sound } from '../../../audio';
import { catalog, choices } from '../../../design/catalog';
import { isOut } from '../../../design/days';
import { PORT_WATTS } from '../../../design/engineering';
import type { Port } from '../../../design/types';
import { EdgePicture, useVerdicts } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { withPort } from './powerSums';

const plugged = (id: string) => withPort(id as Port);

/** What it is plugged in with: a page of its own once there are pads as well, below the dial before. */
export function PortFamily({ design, edit, look }: StationProps) {
  const { name } = design;
  /** What the plug of a port lets through, and what that means for this phone. */
  const carries = (port: Port) => {
    const most = PORT_WATTS[port];
    if (!most) return [];
    const less = withPort(port)(design).inside.charge < design.inside.charge;
    // A plug may be ready for more than anybody makes, and nobody knows that of it by then.
    const best = Math.max(...catalog.charge.filter((a) => isOut(a, design)).map((a) => a.value));
    return [
      most < best ? `Up to ${most} W` : 'Takes any charger on sale',
      ...(less ? [`Charging drops from ${design.inside.charge} W`] : []),
    ];
  };
  const rules = useVerdicts(design, choices.port, plugged, (d) => d.details.port);
  return (
    <Family
      label="Charging port"
      options={choices.port}
      value={design.details.port}
      shelves={design}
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
