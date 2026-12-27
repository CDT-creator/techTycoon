import { useEffect, useMemo } from 'react';
import { sound } from '../../../audio';
import { limits } from '../../../design/engineering';
import { screenBox } from '../../../design/layout';
import type { PhoneDesign } from '../../../design/types';
import { factsOf, figuresOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { useUnits } from '../../design/units';
import { inline } from '../../design/words';
import { measure, ReasonList, signed } from '../../kit';
import { Dial } from '../Dial';
import { Family } from '../Family';
import type { Size } from '../pictures/bodyPull';
import { SizeSheet } from '../pictures/bodySheet';
import type { StationProps } from '../station';
import { showOutcome, tryOn, useTrying } from '../trying';
import { type ReadySize, readySizes, sizeIn, sizeIs } from './drawingSizes';

const inches = (n: number) => measure(n, 0.1, 'in');
const resized = (design: PhoneDesign, { width, height }: Size) =>
  patch('body', { width, height })(design);

/** How large it is: pulled into shape on the sheet, set on a dial, or taken ready-made. */
export function SizePage({ design, edit, look, expert }: StationProps) {
  const { name, year } = design;
  // The sheet and the dials follow a size that is only being tried.
  const shown = useTrying((s) => s.phone) ?? design;
  const { body } = shown;
  useEffect(() => () => tryOn(null), []);
  const { length, weight } = useUnits();
  const sizes = useMemo(() => readySizes(year), [year]);
  const shared = { design: shown, edit, note: `Changed the size of ${name}`, format: length };
  const { comfort } = figuresOf(shown).scores;
  const draw = (size: Size) => {
    edit(patch('body', size), 'body.size', `Drew ${name} a new outline`);
    look('whole');
  };
  return (
    <>
      <SizeSheet
        design={shown}
        // One pull is one change, however long it takes, so it counts once the finger lets go.
        onPull={(size) => showOutcome(() => draw(size))}
        onSize={(size) => (sizeIs(design.body, size) ? tryOn(null) : draw(size))}
      />
      <Dial label="Width" dial="width" value={body.width} {...limits.width} {...shared} />
      <Dial label="Height" dial="height" value={body.height} {...limits.height} {...shared} />
      <h3>Ready-made sizes</h3>
      <Family
        label="Ready-made sizes"
        options={sizes}
        value={sizeIn(sizes, design.body)}
        figure={(s) => inches(factsOf(resized(design, s)).screen.diagonal)}
        facts={(s) => {
          const next = figuresOf(resized(design, s));
          const by = next.weight - figuresOf(design).weight;
          return [
            `${length(s.width)} × ${length(s.height)}`,
            Math.abs(by) < 0.5 ? `Still ${weight(next.weight)}` : signed(by, weight),
            `Room for ${measure(Math.round(next.space.total), 1, 'cm³')}`,
          ];
        }}
        onPick={(s) => {
          sound('pick');
          edit((d) => resized(d, s), 'body.size', `Gave ${name} the ${inline(s.name)} size`);
          look('whole');
        }}
        picture={(s) => <SizePicture size={s} design={design} />}
      />
      {expert && (
        <>
          <h3>
            Comfort <span className="figure">{comfort.value}</span>
          </h3>
          <ReasonList reasons={comfort.reasons} />
        </>
      )}
    </>
  );
}

/** Outlines at one scale, so they can be compared by eye. */
function SizePicture({ size, design }: { size: ReadySize; design: PhoneDesign }) {
  const { width, height } = size;
  const { radius } = design.body;
  const screen = screenBox(resized(design, size));
  return (
    <svg viewBox="-128 -98 256 196" className="drawing-size" aria-hidden>
      <rect x={-width / 2} y={89 - height} width={width} height={height} rx={radius} />
      <rect
        x={screen.x - screen.width / 2}
        y={89 - height / 2 - screen.y - screen.height / 2}
        width={screen.width}
        height={screen.height}
        rx={screen.radius}
      />
    </svg>
  );
}
