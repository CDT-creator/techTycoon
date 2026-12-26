import { ArrowRight, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sound } from '../../audio';
import { starters } from '../../design/presets';
import { useGame } from '../../state/store';
import { fit } from '../../three/studio';
import { Button, IconButton, SegmentedControl } from '../kit';
import { useBackdrop, usePhoneModel } from '../usePhone';
import { blankPhone, LAST_YEAR } from './blank';
import { YearNotes } from './YearNotes';
import { HoldPhotos } from './Photo';
import { Stage } from './Stage';
import { Starters } from './Starters';
import { closeNewPhone, modelName, startFrom } from './starting';
import { useTurntable } from './useTurntable';
import { YearDial } from './YearDial';

type Way = 'blank' | 'finished';
const WAYS: { id: Way; label: string }[] = [
  { id: 'blank', label: 'Blank phone' },
  { id: 'finished', label: 'Finished design' },
];
/** Room for the tallest phone of any year, so they can be seen to grow. */
const VIEW = { yaw: -0.46, pitch: 0.1, distance: fit(9, 17.4), x: 0, y: -0.7 };

/** Two ways to begin: a plain phone of any year, or a finished design to change. */
export function NewPhone() {
  const company = useGame((s) => s.company);
  const [way, setWay] = useState<Way>('blank');
  const [year, setYear] = useState(LAST_YEAR);
  const [starter, setStarter] = useState(() => starters.find((d) => d.name === 'Nightjar')!);
  // The dial can run past many years a second. The model waits for it to slow down.
  const settled = useSettled(year, 130);
  const blank = useMemo(() => ({ ...blankPhone(settled), id: 'blank' }), [settled]);

  const design = way === 'blank' ? blank : starter;
  const model = usePhoneModel(design);
  const rested = useTurntable(model, VIEW);
  useBackdrop(design.backdrop);

  const start = () => {
    sound('success');
    if (way === 'blank') startFrom(blankPhone(year), modelName());
    else startFrom(starter);
  };
  return (
    <Stage
      label="A new phone"
      poster={String(way === 'blank' ? year : starter.year)}
      top={
        <div className="home-bar">
          <h1>New phone</h1>
          <IconButton
            label="Close"
            icon={X}
            onClick={() => {
              sound('close');
              closeNewPhone();
            }}
          />
        </div>
      }
    >
      <div className="home-new">
        <SegmentedControl
          label="How to begin"
          options={WAYS}
          value={way}
          onChange={(to) => {
            sound('tap');
            setWay(to);
          }}
        />
        <HoldPhotos value={!rested}>
          {way === 'blank' ? (
            <>
              <YearDial value={year} onChange={setYear} />
              <YearNotes year={settled} />
            </>
          ) : (
            <Starters
              value={starter.id}
              company={company}
              onPick={(d) => {
                sound('pick');
                setStarter(d);
              }}
            />
          )}
        </HoldPhotos>
      </div>
      <div className="home-start">
        <Button kind="primary" size="l" wide iconEnd={ArrowRight} onClick={start}>
          {way === 'blank' ? `Start in ${year}` : `Start from ${starter.name}`}
        </Button>
      </div>
    </Stage>
  );
}

/** The value once it has stopped changing for a moment. */
function useSettled<T>(value: T, wait: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer);
  }, [value, wait]);
  return settled;
}
