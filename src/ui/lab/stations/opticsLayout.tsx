import { useDeferredValue, useMemo } from 'react';
import { sound } from '../../../audio';
import { choices, pricedIn } from '../../../design/catalog';
import type { Option } from '../../../design/catalog/types';
import { limits } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { patch } from '../../design/panel';
import { BackPicture, verdict, verdicts } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { Slider } from '../../kit';
import { Family } from '../Family';
import type { StationProps } from '../station';

type Camera = PhoneDesign['camera'];
type Key = 'arrangement' | 'housing' | 'place';

interface WayProps extends StationProps {
  /** What is being chosen, and how the recap puts it. */
  label: string;
  field: Key;
  options: Option[];
  view?: 'corner' | 'top';
  note(name: string): string;
}

/** A choice about where the lenses go or what holds them, drawn on the back of this very phone. */
export function WayFamily({ design, edit, look, label, field, options, view, note }: WayProps) {
  const { body, back, camera, inside, year } = design;
  const change = (id: string) => patch('camera', { [field]: id } as Partial<Camera>);
  const rules = useMemo(
    () => verdicts(options, (o) => verdict(design, change(o.id), (d) => d.camera[field])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [design, options, field],
  );
  return (
    <Family
      label={label}
      options={useMemo(() => pricedIn(options, year), [options, year])}
      value={camera[field]}
      year={year}
      disabled={(o) => rules.get(o.id)!.blocked}
      trouble={(o) => rules.get(o.id)!.tag}
      onPick={(o) => {
        sound('pick');
        edit(change(o.id), `camera.${field}`, note(inline(o.name)));
        look('camera');
      }}
      fill
      picture={(o) => (
        <BackPicture
          body={body}
          back={back}
          camera={camera}
          unlock={inside.unlock}
          aspect={1.32}
          view={view}
          {...{ [field]: o.id }}
        />
      )}
    />
  );
}

/** Where the lenses sit on the back, and how large they look. */
export function LayoutPage(props: StationProps) {
  const { design, edit, look } = props;
  const { camera, name } = design;
  // While the slider moves, the small backs catch up when there is time.
  const settled = { ...props, design: useDeferredValue(design) };
  return (
    <div className="optics-plain">
      <WayFamily
        {...settled}
        label="Arrangement"
        field="arrangement"
        options={choices.arrangement}
        note={(way) => `Set the lenses of ${name} to ${way}`}
      />
      <h3>Place on the back</h3>
      <WayFamily
        {...settled}
        label="Place"
        field="place"
        options={choices.cameraPlace}
        view="top"
        note={(way) => `Moved the camera of ${name} to the ${way}`}
      />
      <Slider
        label="Size of the rings"
        value={camera.scale}
        {...limits.scale}
        standard={1}
        format={(n) => `${Math.round(n * 100)}%`}
        ends={['Discreet', 'Bold']}
        onChange={(scale) => {
          edit(patch('camera', { scale }), 'camera.scale', `Resized the lens rings of ${name}`);
          look('camera');
        }}
      />
    </div>
  );
}
