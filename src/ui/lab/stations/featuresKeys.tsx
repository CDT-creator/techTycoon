import { useMemo, useRef } from 'react';
import { choices } from '../../../design/catalog';
import type { FrontButton, PhoneDesign, SideKey } from '../../../design/types';
import { patch } from '../../design/panel';
import { EdgePicture, FrontPicture } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { PeekContext } from '../../kit';
import type { StationProps } from '../station';
import { useTrial } from './coreTrial';
import { withButton } from './featuresButton';
import { edgeOf, type Fitting } from './featuresParts';
import { Group } from './featuresSound';
import { useFollow } from './opticsFollow';

const keyed: Fitting = (id) => patch('details', { sideKey: id as SideKey });
const fronted: Fitting = (id) => (d) => withButton(d, id as FrontButton);

export function KeysPage({ design, edit, look }: StationProps) {
  const { front, name } = design;
  const trial = useTrial(design, edit);
  const second = useRef<HTMLHeadingElement>(null);
  useFollow(second, look, 'keys', 'front');
  // Each button brings the border it needs, so its picture has to show that too.
  const borders = useMemo(
    () =>
      new Map(choices.frontButton.map(({ id }) => [id, fronted(id)(design).display.bezelBottom])),
    [design],
  );
  return (
    <PeekContext value={trial.peek}>
      <Group
        label="Keys on the side"
        group="sideKey"
        design={design}
        fitting={keyed}
        kept={(d) => d.details.sideKey}
        onPick={(o) => {
          trial.edit(
            keyed(o.id),
            'details.sideKey',
            `Chose the side keys of ${name}: ${inline(o.name)}`,
          );
          look('keys');
        }}
        picture={(o, d) => <Sides design={d} sideKey={o.id as SideKey} />}
      />
      <Group
        ref={second}
        label="Button on the front"
        group="frontButton"
        design={design}
        fitting={fronted}
        kept={(d) => d.front.button}
        onPick={(o) => {
          if (o.id === front.button) return;
          trial.edit(
            fronted(o.id),
            'front.button',
            `Chose the front button of ${name}: ${inline(o.name)}`,
          );
          look('front');
        }}
        picture={(o, { body, display, front, frame }) => (
          <FrontPicture
            {...{ body, display, front }}
            frame={frame.colour}
            crop="bottom"
            button={o.id as FrontButton}
            bezelBottom={borders.get(o.id)}
          />
        )}
      />
      <p className="features-note">
        The lower border makes room for a button by itself. The colour of the keys is chosen at the
        brand desk.
      </p>
    </PeekContext>
  );
}

/** Both long edges, with the keys that differ ringed. */
function Sides({ design, sideKey }: { design: PhoneDesign; sideKey: SideKey }) {
  const shutter = sideKey === 'camera' || sideKey === 'both';
  const shared = {
    ...edgeOf(design),
    span: 48,
    aspect: 0.66,
    tall: true,
    point: 'mute action camera',
    sideKey,
  } as const;
  return (
    <span className="features-pair">
      <EdgePicture {...shared} side="left" at="volumeUp" />
      <EdgePicture {...shared} side="right" at={shutter ? 'camera' : 'power'} />
    </span>
  );
}
