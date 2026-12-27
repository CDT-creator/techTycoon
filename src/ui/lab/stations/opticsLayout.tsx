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
import type { StationProps } from '../station';
import { FIRST_PAIR, oneMore, useOptics, withLenses } from './opticsRules';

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
      year={year}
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
  const { year } = design;
  return (
    <>
      <div className="lab-family-says">
        <b>One lens</b>
        <p>
          {year < FIRST_PAIR
            ? `There is nothing to arrange. The first phones with a second one come in ${FIRST_PAIR}.`
            : 'There is nothing to arrange. Add a second one and there are ways to lay them out.'}
        </p>
      </div>
      {year >= FIRST_PAIR && (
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
      )}
    </>
  );
}

/** Two lenses cannot sit in one place, so that way is only listed where an old design still has it. */
const LAID = choices.arrangement.filter((o) => o.id !== 'single');

/** Where the lenses sit on the back, and how large they look. */
export function LayoutPage(props: StationProps) {
  const { design, edit, look } = props;
  const { camera, name } = design;
  // While the slider moves, the small backs catch up when there is time.
  const settled = { ...props, design: useDeferredValue(design) };
  return (
    <div className="optics-plain">
      {camera.lenses.length > 1 ? (
        <WayFamily
          {...settled}
          label="Arrangement"
          field="arrangement"
          options={camera.arrangement === 'single' ? choices.arrangement : LAID}
          note={(way) => `Set the lenses of ${name} to ${way}`}
        />
      ) : (
        <Alone {...props} />
      )}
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
