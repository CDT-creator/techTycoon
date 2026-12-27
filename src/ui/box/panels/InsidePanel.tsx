import { type CSSProperties, memo, useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { choices } from '../../../design/catalog';
import type { BoxDesign, BoxStyle } from '../../../design/types';
import { readable } from '../../../three/box/colour';
import { useGame } from '../../../state/store';
import { OptionGrid, type Segment, SegmentedControl, TextField } from '../../kit';
import { messagesFor } from '../messages';
import type { BoxPanelProps } from '../panel';
import { BoxPhoto } from '../pictures/pictures';
import { inksOf } from '../pictures/rail';
import type { Spot } from '../useBoxCamera';
import { ColourChoice } from './ColourChoice';

type Part = 'message' | 'tray' | 'lining';
const parts: (Segment<Part> & { spot: Spot })[] = [
  { id: 'tray', label: 'Tray', spot: 'opened' },
  { id: 'lining', label: 'Lining', spot: 'opened' },
  { id: 'message', label: 'Message', spot: 'message' },
];

/** What people see once the lid is off. */
export const InsidePanel = memo(function InsidePanel(p: BoxPanelProps) {
  const [part, setPart] = useState<Part>('tray');
  return (
    <>
      <SegmentedControl
        label="Part of the inside"
        options={parts}
        value={part}
        onChange={(to) => {
          sound('tap');
          setPart(to);
          p.look(parts.find((x) => x.id === to)!.spot);
        }}
      />
      {part === 'message' && <Message {...p} />}
      {part === 'tray' && <TrayChoice {...p} />}
      {part === 'lining' && <Lining {...p} />}
    </>
  );
});

/** What the ribbon is for depends on how the box opens. */
const RIBBON: Record<BoxStyle, string> = {
  lid: 'A tab under the phone lifts it out of the tray.',
  magnetic: 'A tab under the phone lifts it out of the tray.',
  sleeve: 'A tab under the phone lifts it out of the tray.',
  slim: 'A tab under the phone lifts it off its card.',
  drawer: 'A loop to pull the drawer by, and a tab that lifts the phone.',
  tube: 'A loop at the top to draw the phone out by.',
};

const FINGERS = 'People dig the phone out with a finger. It works, with less ceremony.';
const PLAIN: Record<BoxStyle, string> = {
  lid: FINGERS,
  magnetic: FINGERS,
  sleeve: FINGERS,
  slim: FINGERS,
  drawer: 'A half-moon cut in the case shows where to push. Tidy, and a little plain.',
  tube: 'The phone has to be tipped out. Hold the other hand under it.',
};

function TrayChoice({ design, edit, look }: BoxPanelProps) {
  const { box, name, back, frame } = design;
  const phone = useMemo(() => ({ name, back, frame }), [name, back, frame]);
  return (
    <>
      <OptionGrid
        label="Tray"
        options={choices.tray}
        value={box.tray}
        year={design.year}
        fill
        picture={(o) => <BoxPhoto kind="tray" id={o.id as BoxDesign['tray']} />}
        onChange={(id, o) => {
          sound('pick');
          const tray = id as BoxDesign['tray'];
          edit({ tray }, 'tray', `Laid ${name} in ${o.name.toLowerCase()}`);
          look('opened');
        }}
      />
      <OptionGrid
        label="Ribbon"
        options={[
          { id: 'with', name: 'With a ribbon', blurb: RIBBON[box.style], cost: 0.15 },
          { id: 'without', name: 'No ribbon', blurb: PLAIN[box.style], cost: 0 },
        ]}
        value={box.ribbon ? 'with' : 'without'}
        fill
        picture={(o) => <BoxPhoto kind="ribbon" id={o.id as 'with' | 'without'} />}
        onChange={(id) => {
          sound('pick');
          const ribbon = id === 'with';
          const note = `${ribbon ? 'Added a ribbon to' : 'Took the ribbon out of'} the ${name} box`;
          edit({ ribbon }, 'ribbon', note);
          look('opened');
        }}
      />
      <ColourChoice
        label="Tray colour"
        field="trayColour"
        value={box.trayColour}
        range="card"
        phone={phone}
        edit={edit}
        onLook={() => look('opened')}
      />
    </>
  );
}

function Lining({ design, edit, look }: BoxPanelProps) {
  const { box, name, back, frame } = design;
  const phone = useMemo(() => ({ name, back, frame }), [name, back, frame]);
  return (
    <section className="design-stack">
      <p className="design-lead">
        The colour nobody expects. It shows for the first time as the box opens.
      </p>
      <ColourChoice
        label="Lining"
        field="inside"
        value={box.inside}
        range="card"
        stock={box.stock}
        phone={phone}
        edit={edit}
        onLook={() => look('opened')}
      />
    </section>
  );
}

function Message({ design, edit, look }: BoxPanelProps) {
  const company = useGame((s) => s.company);
  const { box, name } = design;
  const { inside } = inksOf(design);
  const style = { '--lid': inside, '--words': readable(box.accent, inside, 3) } as CSSProperties;
  const lines = useMemo(() => messagesFor(design, company), [design, company]);
  const write = (message: string) => {
    edit({ message }, 'message', `Wrote “${message.trim()}” under the lid of ${name}`);
    look('message');
  };
  return (
    <section className="design-stack">
      <TextField
        label="Message inside"
        value={box.message}
        max={60}
        placeholder="Leave it empty for a plain lid"
        onChange={write}
      />
      <ul className="box-messages" style={style} aria-label="Ideas for a message">
        {lines.map((line) => (
          <li key={line}>
            <button
              type="button"
              aria-pressed={box.message === line}
              onClick={() => {
                sound('pick');
                write(line);
              }}
            >
              {line}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
