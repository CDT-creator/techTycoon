import { useMemo } from 'react';
import { sound } from '../../../audio';
import { choices, pricedIn } from '../../../design/catalog';
import { limits } from '../../../design/engineering';
import type { BackPattern, PhoneDesign } from '../../../design/types';
import { distance, partners } from '../../design/paint';
import { patch } from '../../design/panel';
import { PatternSample } from '../../design/pictures/Photo';
import { paintNote } from '../../design/words';
import { measure, Slider } from '../../kit';
import { Family } from '../Family';
import type { StationProps } from '../station';
import { Paints } from './brandPaints';

/** Colours closer than this look like one. */
const LOST = 60;

const percent = (n: number) => measure(Math.round(n * 100), 1, '%');
/** A pattern in the colour of the back itself would not be seen, so it borrows one that suits. */
const wearing = (design: PhoneDesign, id: string): PhoneDesign => {
  const { colour, colour2 } = design.back;
  const lost = id !== 'solid' && distance(colour, colour2) < LOST;
  return patch('back', {
    pattern: id as BackPattern,
    colour2: lost ? (partners(colour)[1] ?? colour2) : colour2,
  })(design);
};

/** Twelve patterns, tried on this very back in its own colours. */
export function PatternPage({ design, edit, look }: StationProps) {
  const { name, year, back } = design;
  const second = useMemo(() => partners(back.colour), [back.colour]);
  return (
    <>
      <div className="brand-patterns">
        <Family
          label="Pattern"
          options={pricedIn(choices.pattern, year)}
          value={back.pattern}
          shelves={design}
          fill
          onPick={(p) => {
            sound('pick');
            edit(
              (d) => wearing(d, p.id),
              'back.pattern',
              p.id === 'solid'
                ? `Went back to a plain back for ${name}`
                : `Tried the ${p.name.toLowerCase()} pattern on ${name}`,
            );
            look('back');
          }}
          picture={(p) => <PatternSample design={wearing(design, p.id)} />}
        />
      </div>
      {back.pattern !== 'solid' && (
        <>
          <Slider
            label="Strength"
            value={back.patternStrength}
            {...limits.patternStrength}
            standard={0.5}
            format={percent}
            ends={['A hint', 'Full colour']}
            onChange={(patternStrength) => {
              edit(
                patch('back', { patternStrength }),
                'back.strength',
                `Adjusted the pattern on ${name}`,
              );
              look('back');
            }}
          />
          <Paints
            rolled
            label="Second colour"
            suits={second}
            value={back.colour2}
            onChange={(hex) => {
              edit(
                patch('back', { colour2: hex }),
                'second.colour',
                paintNote('pattern', name, hex),
              );
              look('back');
            }}
          />
        </>
      )}
    </>
  );
}
