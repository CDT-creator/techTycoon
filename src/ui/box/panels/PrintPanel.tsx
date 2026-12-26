import { memo, useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { choices } from '../../../design/catalog';
import type { BoxArt, BoxDesign, BoxPattern } from '../../../design/types';
import { OptionGrid, type Segment, SegmentedControl, TextField } from '../../kit';
import type { BoxPanelProps } from '../panel';
import { BoxPhoto, Proof, usePortraits } from '../pictures/pictures';
import type { Spot } from '../useBoxCamera';
import { ColourChoice } from './ColourChoice';

type Part = 'art' | 'pattern' | 'colour' | 'print' | 'words';
const parts: (Segment<Part> & { spot: Spot })[] = [
  { id: 'art', label: 'Picture', spot: 'front' },
  { id: 'pattern', label: 'Pattern', spot: 'front' },
  { id: 'colour', label: 'Colour', spot: 'whole' },
  { id: 'print', label: 'Finish', spot: 'whole' },
  { id: 'words', label: 'Side', spot: 'words' },
];

/** They all cost the same few cents, which would only be in the way. */
const patterns = choices.boxPattern.map(({ id, name, blurb }) => ({ id, name, blurb }));

/** What is printed on the outside, and how. */
export const PrintPanel = memo(function PrintPanel(p: BoxPanelProps) {
  const { look } = p;
  const [part, setPart] = useState<Part>('art');
  return (
    <>
      <SegmentedControl
        label="Part of the print"
        options={parts}
        value={part}
        onChange={(to) => {
          sound('tap');
          setPart(to);
          look(parts.find((x) => x.id === to)!.spot);
        }}
      />
      {(part === 'art' || part === 'pattern') && <Artwork {...p} part={part} />}
      {part === 'colour' && <Colours {...p} />}
      {part === 'print' && <Finish {...p} />}
      {part === 'words' && <SideText {...p} />}
    </>
  );
});

/** Flat prints of the front with each picture, or each pattern, on it. */
function Artwork({ design, edit, look, part }: BoxPanelProps & { part: 'art' | 'pattern' }) {
  const from = usePortraits();
  const { box, name } = design;
  if (part === 'art')
    return (
      <OptionGrid
        label="Picture on the front"
        variant="compact"
        options={choices.boxArt}
        value={box.art}
        fill
        picture={(o) => <Proof art={o.id as BoxArt} from={from} />}
        onChange={(id) => {
          const art = id as BoxArt;
          sound('pick');
          // A lid that is all pattern needs one.
          const pattern = art === 'pattern' && box.pattern === 'none' ? 'waves' : box.pattern;
          edit({ art, pattern }, 'art', `Changed the front of the ${name} box`);
          look('front');
        }}
      />
    );
  return (
    <OptionGrid
      label="Pattern"
      variant="compact"
      options={patterns}
      value={box.pattern}
      fill
      disabled={(o) => o.id === 'none' && box.art === 'pattern' && 'The pattern is the picture'}
      picture={(o) => <Proof pattern={o.id as BoxPattern} from={from} />}
      onChange={(id, o) => {
        sound('pick');
        const note =
          id === 'none'
            ? `Took the pattern off the ${name} box`
            : `Printed ${o.name.toLowerCase()} on the ${name} box`;
        edit({ pattern: id as BoxPattern }, 'pattern', note);
        look('front');
      }}
    />
  );
}

function Colours({ design, edit, look }: BoxPanelProps) {
  const { box, name, back, frame } = design;
  const phone = useMemo(() => ({ name, back, frame }), [name, back, frame]);
  const shared = { phone, stock: box.stock, edit, onLook: () => look('whole') };
  return (
    <>
      <ColourChoice {...shared} label="Box" field="colour" value={box.colour} range="card" />
      <ColourChoice
        {...shared}
        label="Lettering, ribbon and seal"
        field="accent"
        value={box.accent}
        range="ink"
      />
    </>
  );
}

function Finish({ design, edit, look }: BoxPanelProps) {
  const { box, name } = design;
  return (
    <OptionGrid
      label="Print finish"
      options={choices.boxPrint}
      value={box.print}
      fill
      picture={(o) => <BoxPhoto kind="print" id={o.id as BoxDesign['print']} />}
      onChange={(id, o) => {
        sound('pick');
        const print = id as BoxDesign['print'];
        edit({ print }, 'print', `Printed the ${name} box: ${o.name.toLowerCase()}`);
        look('whole');
      }}
    />
  );
}

const SIDE_LINES = [
  'Designed to be repaired.',
  'Five years of updates.',
  'Made in small numbers.',
  'Please recycle this box.',
];

function SideText({ design, edit, look }: BoxPanelProps) {
  const { box, name } = design;
  const write = (sideText: string) => {
    edit({ sideText }, 'side', `Wrote on the side of the ${name} box`);
    look('words');
  };
  return (
    <section className="design-stack">
      <TextField
        label="A line for the side"
        value={box.sideText}
        max={70}
        placeholder="Something worth reading in a shop"
        hint="It goes beside the storage, screen and battery, which are filled in for you."
        onChange={write}
      />
      <ul className="box-lines" aria-label="Suggestions">
        {SIDE_LINES.map((line) => (
          <li key={line}>
            <button
              type="button"
              aria-pressed={box.sideText === line}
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
