import { limits } from '../../../design/engineering';
import { factsOf, figuresOf } from '../../design/figures';
import { patch } from '../../design/panel';
import { sound } from '../../../audio';
import { whyThickness } from '../../design/thinness';
import { useUnits } from '../../design/units';
import { measure } from '../../kit';
import { Dial } from '../Dial';
import { Meter } from '../Meter';
import { StackDrawing } from '../pictures/bodyStack';
import type { StationProps } from '../station';
import { FixButton } from './brandChoice';

/** How deep it is, what fills that depth, and which part is to blame. */
export function ThicknessPage({ design, edit, look, expert }: StationProps) {
  const { name } = design;
  const { thick } = useUnits();
  const { thickness } = design.body;
  const facts = factsOf(design);
  const { thinnest, space } = figuresOf(design);
  const spare = thickness - thinnest;
  const possible = thinnest <= limits.thickness.max;
  const thicker = factsOf(patch('body', { thickness: thickness + 1 })(design));
  const won = Math.round((thicker.batteryRoom - facts.batteryRoom) / 50) * 50;
  return (
    <>
      <StackDrawing design={design} />
      <Dial
        label="Thickness"
        dial="thickness"
        design={design}
        edit={edit}
        note={`Changed how thick ${name} is`}
        value={thickness}
        {...limits.thickness}
        least={{ value: thinnest, why: `The insides need ${thick(thinnest)}.` }}
        less
        format={thick}
      />
      <div className="drawing-why">
        <b>
          {spare > 0.01
            ? `It could be ${thick(thinnest)}`
            : spare < -0.01
              ? `Too thin by ${thick(-spare)}`
              : 'As thin as it goes'}
        </b>
        {Math.abs(spare) > 0.01 && possible && (
          <FixButton
            onPick={() => {
              sound('pick');
              edit(
                patch('body', { thickness: thinnest }),
                'body.thinnest',
                `Made ${name} ${thick(thinnest)} thick`,
              );
              look('profile');
            }}
          >
            {`Make it ${thick(thinnest)}`}
          </FixButton>
        )}
        <p>{whyThickness(facts)}</p>
      </div>
      <Meter
        label="Space inside"
        value={space.used}
        max={Math.max(space.total, space.used)}
        text={`${measure(space.used, 0.1)} of ${measure(space.total, 0.1, 'cm³')}`}
        note={
          space.total >= space.used
            ? `Another ${thick(1)} would make room for ${measure(won, 1, 'mAh')} more battery.`
            : 'The parts need more than there is.'
        }
      />
      {expert && (
        <>
          <h3>What each part needs</h3>
          {NEEDS.filter(([id]) => facts.needs[id] > 0).map(([id, label]) => (
            <Meter
              key={id}
              label={label}
              value={facts.needs[id]}
              max={Math.max(thickness, thinnest)}
              text={thick(facts.needs[id])}
            />
          ))}
        </>
      )}
    </>
  );
}

const NEEDS = [
  ['camera', 'Deepest camera, less its bump'],
  ['layers', 'Screen, cooling, board and back'],
  ['space', 'Everything packed in'],
  ['port', 'Charging port'],
  ['socket', 'Headphone socket'],
  ['stylus', 'Stylus'],
] as const;
