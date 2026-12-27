import { useMemo } from 'react';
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
import { SizeSheet } from '../pictures/bodySheet';
import type { StationProps } from '../station';
import { type ReadySize, readySizes, sizeIn } from './drawingSizes';

const inches = (n: number) => measure(n, 0.1, 'in');
const resized = (design: PhoneDesign, { width, height }: ReadySize) =>
  patch('body', { width, height })(design);

/** How large it is: pulled into shape on the sheet, set on a dial, or taken ready-made. */
export function SizePage({ design, edit, look, expert }: StationProps) {
  const { name, body, year } = design;
  const { length, weight } = useUnits();
  const sizes = useMemo(() => readySizes(year), [year]);
  const shared = { design, edit, note: `Changed the size of ${name}`, format: length };
  const { comfort } = figuresOf(design).scores;
  return (
    <>
      <SizeSheet
        design={design}
        onSize={(size) => {
          edit(patch('body', size), 'body.size', `Drew ${name} a new outline`);
          look('whole');
        }}
      />
      <Dial label="Width" dial="width" value={body.width} {...limits.width} {...shared} />
      <Dial label="Height" dial="height" value={body.height} {...limits.height} {...shared} />
      <h3>Ready-made sizes</h3>
      <Family
        label="Ready-made sizes"
        options={sizes}
        value={sizeIn(sizes, body)}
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
