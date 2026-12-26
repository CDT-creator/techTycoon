import { memo, useCallback, useMemo } from 'react';
import { sound } from '../../../../audio';
import { choices } from '../../../../design/catalog';
import { limits } from '../../../../design/engineering';
import type { BackPattern, Hex, PhoneDesign } from '../../../../design/types';
import { measure, OptionGrid, Slider } from '../../../kit';
import { Colours } from '../../Colours';
import { partners } from '../../paint';
import { type PanelProps, patch } from '../../panel';
import { PatternSample } from '../../pictures/Photo';
import { paintNote } from '../../words';

interface PatternPickerProps extends PanelProps {
  /** The parts of the design that change these pictures. */
  back: PhoneDesign['back'];
  body: PhoneDesign['body'];
}

const percent = (n: number) => measure(Math.round(n * 100), 1, '%');

/** Twelve patterns, drawn on this very back in its own colours. */
export const PatternPicker = memo(
  function PatternPicker({ design, back, edit, look }: PatternPickerProps) {
    const { name, year } = design;
    const { pattern, patternStrength, colour, colour2 } = back;
    const second = useMemo(() => partners(colour), [colour]);
    const paintSecond = useCallback(
      (hex: Hex) => {
        edit(patch('back', { colour2: hex }), 'back.colour2', paintNote('pattern', name, hex));
        look('back');
      },
      [edit, look, name],
    );
    return (
      <section className="design-stack">
        <OptionGrid
          label="Pattern"
          options={choices.pattern}
          value={pattern}
          year={year}
          variant="compact"
          fill
          onChange={(id, option) => {
            sound('pick');
            const plain = id === 'solid';
            edit(
              patch('back', { pattern: id as BackPattern }),
              'back.pattern',
              plain
                ? `Went back to a plain back for ${name}`
                : `Tried the ${option.name.toLowerCase()} pattern on ${name}`,
            );
            look('back');
          }}
          picture={(p) => (
            <PatternSample
              design={{ ...design, back: { ...back, pattern: p.id as BackPattern } }}
            />
          )}
        />
        {pattern !== 'solid' && (
          <>
            <Slider
              label="Strength"
              value={patternStrength}
              {...limits.patternStrength}
              standard={0.5}
              format={percent}
              ends={['A hint', 'Full colour']}
              onChange={(n) => {
                edit(
                  patch('back', { patternStrength: n }),
                  'back.strength',
                  `Adjusted the pattern on ${name}`,
                );
                look('back');
              }}
            />
            <Colours label="Second colour" suits={second} value={colour2} onChange={paintSecond} />
          </>
        )}
      </section>
    );
  },
  (a, b) =>
    a.back === b.back &&
    a.body === b.body &&
    a.design.year === b.design.year &&
    a.design.name === b.design.name,
);
