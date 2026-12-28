import { Plus } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { sound } from '../../../audio';
import { choices, pricedIn } from '../../../design/catalog';
import type { Option } from '../../../design/catalog/types';
import { limits } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { patch } from '../../design/panel';
import { BackPicture, useVerdicts } from '../../design/pictures/parts';
import { inline } from '../../design/words';
import { Button, Slider } from '../../kit';
import { Family } from '../Family';
import { Plain } from '../Plain';
import type { StationProps } from '../station';
import { offered } from './offers';
import { oneMore, useOptics, waysToLay, withLenses } from './opticsRules';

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
  const rules = useVerdicts(design, options, change, (d) => d.camera[field]);
  return (
    <Family
      label={label}
      options={useMemo(() => pricedIn(options, year), [options, year])}
      value={camera[field]}
      shelves={design}
      disabled={(o) => rules(o).blocked}
      trouble={(o) => rules(o).tag}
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

/** One lens leaves nothing to arrange, so the page offers a second one instead of the ways to lay it. */
function Alone({ design, edit, look }: StationProps) {
  return (
    <>
      <div className="lab-family-says">
        <b>One lens</b>
        <p>There is nothing to arrange. Add a second one and there are ways to lay them out.</p>
      </div>
      <Button
        size="s"
        icon={Plus}
        onClick={() => {
          const { lenses, note } = oneMore(design);
          sound('pick');
          edit((d) => withLenses(d, lenses), 'camera.add', note);
          useOptics.setState({ at: lenses.length - 1 });
          look('camera');
        }}
      >
        Add a lens
      </Button>
    </>
  );
}

/** How several lenses stand to each other, and where they sit on the back. */
export function LayoutPage(props: StationProps) {
  const { body, back, camera, name, year, day, own } = props.design;
  // While the slider moves, the small backs catch up when there is time.
  const settled = { ...props, design: useDeferredValue(props.design) };
  const ways = useMemo(
    () => offered(waysToLay(camera), { year, day, own }, camera.arrangement),
    [camera, year, day, own],
  );
  const [only, second] = ways;
  return (
    <div className="optics-plain">
      {camera.lenses.length < 2 ? (
        <Alone {...props} />
      ) : only && !second ? (
        <Plain name={only.name} picture={<BackPicture {...{ body, back, camera }} aspect={1.32} />}>
          {only.blurb}
        </Plain>
      ) : (
        <WayFamily
          {...settled}
          label="Arrangement"
          field="arrangement"
          options={ways}
          note={(way) => `Set the lenses of ${name} to ${way}`}
        />
      )}
      <h3>Place on the back</h3>
      <PlaceFamily {...props} />
      <RingSize {...props} />
    </div>
  );
}

/** Left, centre or right: a page of its own once there are lenses to lay out, beside the housing before. */
export function PlaceFamily(props: StationProps) {
  const { name } = props.design;
  return (
    <WayFamily
      {...props}
      design={useDeferredValue(props.design)}
      label="Place"
      field="place"
      options={choices.cameraPlace}
      view="top"
      note={(way) => `Moved the camera of ${name} to the ${way}`}
    />
  );
}

export function RingSize({ design, edit, look }: StationProps) {
  const { camera, name } = design;
  return (
    <Slider
      label={camera.lenses.length > 1 ? 'Size of the rings' : 'Size of the ring'}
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
  );
}
