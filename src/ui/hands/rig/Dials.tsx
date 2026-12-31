import { type RigSetting, type RigTrial, type Side, SIDES_DOWN } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { ChipRow, SegmentedControl, Slider } from '../../kit';
import { degreesText, like, SIDE_NAMES } from './words';

/** What the dials show before anybody has touched them: something that an ordinary day may bring. */
export function firstSetting(test: RigTrial, { inside }: PhoneDesign): RigSetting {
  switch (test) {
    case 'drop':
      return { test, metres: 1.2, side: 'corner' };
    case 'water':
      return { test, metres: 1, minutes: inside.water === 'none' ? 1 : 30 };
    case 'bend':
      return { test, kilograms: 40 };
    case 'climate':
      return { test, degrees: 65 };
    case 'wear':
      return { test, thousands: 5 };
  }
}

const WEATHER = [
  { id: '-15', label: 'Ski lift, January' },
  { id: '65', label: 'Car, July' },
  { id: '45', label: 'Beach towel' },
];

export const WhichSide = ({ side, onChange }: { side: Side; onChange(side: Side): void }) => (
  <SegmentedControl
    label="Which side down"
    options={SIDES_DOWN.map((id) => ({ id, label: SIDE_NAMES[id] }))}
    value={side}
    onChange={(id) => onChange(id as Side)}
  />
);

interface DialsProps {
  design: PhoneDesign;
  setting: RigSetting;
  onChange(setting: RigSetting): void;
}
/** The one or two amounts that a test asks for. */
export function Dials({ setting, onChange }: DialsProps) {
  switch (setting.test) {
    case 'drop':
      return (
        <>
          <WhichSide side={setting.side} onChange={(side) => onChange({ ...setting, side })} />
          <Slider
            label="Height"
            value={setting.metres}
            min={0.3}
            max={3}
            step={0.1}
            unit="m"
            onChange={(metres) => onChange({ ...setting, metres })}
          />
          <p className="rig-like">{like('fall', setting.metres)}</p>
        </>
      );
    case 'water':
      return (
        <>
          <Slider
            label="Depth"
            value={setting.metres}
            min={0.2}
            max={8}
            step={0.2}
            unit="m"
            onChange={(metres) => onChange({ ...setting, metres })}
          />
          <p className="rig-like">{like('depth', setting.metres)}</p>
          <Slider
            label="Time"
            value={setting.minutes}
            min={1}
            max={120}
            unit="min"
            onChange={(minutes) => onChange({ ...setting, minutes })}
          />
          <p className="rig-like">{like('minutes', setting.minutes)}</p>
        </>
      );
    case 'bend':
      return (
        <>
          <Slider
            label="Weight on its middle"
            value={setting.kilograms}
            min={5}
            max={200}
            step={5}
            unit="kg"
            onChange={(kilograms) => onChange({ ...setting, kilograms })}
          />
          <p className="rig-like">{like('bend', setting.kilograms)}</p>
        </>
      );
    case 'climate':
      return (
        <>
          <Slider
            label="In the chamber"
            value={setting.degrees}
            min={-40}
            max={90}
            format={degreesText}
            onChange={(degrees) => onChange({ ...setting, degrees })}
          />
          <p className="rig-like">{like('cold', setting.degrees)}</p>
          <ChipRow
            label="Weather"
            options={WEATHER}
            value={`${setting.degrees}`}
            onChange={(id) => onChange({ ...setting, degrees: Number(id) })}
          />
        </>
      );
    case 'wear':
      return (
        <>
          <Slider
            label="In and out"
            value={setting.thousands}
            min={1}
            max={40}
            format={(n) => `${n},000 times`}
            onChange={(thousands) => onChange({ ...setting, thousands })}
          />
          <p className="rig-like">
            {like('wear', setting.thousands)}. The keys are pressed forty times as often.
          </p>
        </>
      );
  }
}
