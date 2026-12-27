import { useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { pick } from '../../../design/catalog';
import type { Hex, PhoneDesign } from '../../../design/types';
import type { Focus } from '../../../three/phone/model';
import { materialsOf, paint, partners } from '../../design/paint';
import { patch } from '../../design/panel';
import { paintNote } from '../../design/words';
import { groupKeys } from '../../kit/shared';
import type { StationProps } from '../station';
import { ChoiceButton } from './brandChoice';
import { type Colourway, colourways, wear, wears } from './brandColourways';
import { FaintLogo } from './brandFaint';
import { Paints } from './brandPaints';
import { colourOf, type Painted, PART_NAMES, PartPicker } from './brandParts';

const VIEWS: Record<Painted, Focus> = {
  back: 'back',
  second: 'back',
  frame: 'profile',
  keys: 'keys',
};
const painted = (part: Painted, hex: Hex) =>
  part === 'back' || part === 'frame'
    ? paint(part, hex)
    : part === 'second'
      ? patch('back', { colour2: hex })
      : patch('details', { keyColour: hex });

/** The colours that go with a part before any others: what its material comes in, or a match. */
function suitsFor(part: Painted, { back, frame }: PhoneDesign): Hex[] {
  if (part === 'back' || part === 'frame')
    return pick(materialsOf(part), (part === 'back' ? back : frame).material).colours;
  return part === 'second'
    ? partners(back.colour)
    : [frame.colour, back.colour, ...partners(back.colour)];
}

/** Paint for the outside: one part at a time, or a whole phone in a colourway. */
export function ColourPage({ design, edit, look }: StationProps) {
  const { name, back, frame } = design;
  const [part, setPart] = useState<Painted>('back');
  // The rest of the design has no say in what suits.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const suits = useMemo(
    () => suitsFor(part, design),
    [part, back.material, frame.material, back.colour, frame.colour],
  );
  return (
    <>
      <PartPicker
        design={design}
        value={part}
        onChange={(to) => {
          setPart(to);
          look(VIEWS[to]);
        }}
      />
      {part === 'second' && back.pattern === 'solid' && (
        <p className="brand-hint">It shows once the back has a pattern.</p>
      )}
      <Paints
        key={part}
        label={PART_NAMES[part]}
        suits={suits}
        value={colourOf(design, part)}
        onChange={(hex) => {
          edit(
            painted(part, hex),
            `${part}.colour`,
            paintNote(PART_NAMES[part].toLowerCase(), name, hex),
          );
          look(VIEWS[part]);
        }}
      />
      <FaintLogo {...{ design, edit, look }} />
      <h3>Painted in one go</h3>
      <div
        className="ways"
        role="radiogroup"
        aria-label="Colourways"
        onKeyDown={(e) => groupKeys(e, false)}
      >
        {colourways.map((way) => (
          <ChoiceButton
            key={way.id}
            on={wears(way, design)}
            onPick={() => {
              sound('pick');
              edit(wear(way), 'brand.colourway', `Painted ${name} in ${way.name}`);
              look('back');
            }}
          >
            <WayPicture way={way} />
            <span>{way.name}</span>
          </ChoiceButton>
        ))}
      </div>
    </>
  );
}

function WayPicture({ way }: { way: Colourway }) {
  return (
    <svg viewBox="0 0 44 40" aria-hidden>
      <rect x="6" y="3" width="32" height="60" rx="7" fill={way.frame} />
      <rect x="4.5" y="17" width="3" height="11" rx="1.2" fill={way.keys} />
      <rect x="8" y="5" width="28" height="60" rx="5.5" fill={way.back} />
      <path d="M8 40V31L36 22V40Z" fill={way.second} />
      <circle cx="16" cy="13" r="4.2" fill={way.frame} />
      <circle cx="16" cy="13" r="2.8" fill="#101113" />
    </svg>
  );
}
