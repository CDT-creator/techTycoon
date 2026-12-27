import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useBack } from '../../../app/back';
import { sound } from '../../../audio';
import { starters } from '../../../design/presets';
import type { PhoneDesign } from '../../../design/types';
import { FIRST_YEAR } from '../../../design/years';
import { useGame } from '../../../state/store';
import { fit, type View } from '../../../three/studio';
import { Button, IconButton } from '../../kit';
import { groupKeys } from '../../kit/shared';
import { useRoom } from '../../lab/Backroom';
import '../../lab/lab.css';
import { usePhoneModel } from '../../usePhone';
import { HoldPhotos } from '../Photo';
import { closeNewPhone, startFrom } from '../starting';
import { useAir } from '../useAir';
import { useTurntable } from '../useTurntable';
import { Aims } from './Aims';
import { type Choice, nameOf, originOf, phoneOf, readyIn, type Way } from './choice';
import { Chosen, Era } from './Era';
import './start.css';
import { Fresh, Ready, Yours } from './Ways';
import { YearDial } from './YearDial';

const WAYS: { id: Way; label: string }[] = [
  { id: 'fresh', label: 'By class' },
  { id: 'yours', label: 'From yours' },
  { id: 'ready', label: 'Ready-made' },
];
const NONE = new Set<number>();
const READY = new Set(starters.map((d) => d.year));

/** Small phones look small and large ones large, but none is lost in the room. */
const viewFor = ({ body }: PhoneDesign, back: boolean): View => ({
  yaw: back ? Math.PI - 0.42 : -0.5,
  pitch: 0.1,
  distance: fit(0, 5.6 + body.height * 0.072),
  aspect: 0.6,
  x: 0,
  y: 0,
});

/** The door to the lab: what to start from, which year, and who it is for. */
export function NewPhone() {
  const company = useGame((s) => s.company);
  const designs = useGame((s) => s.designs);
  const own = useMemo(() => designs.toSorted((a, b) => b.updatedAt - a.updatedAt), [designs]);
  const [choice, setChoice] = useState<Choice>(() => {
    const year = own[0]?.year ?? FIRST_YEAR;
    return {
      way: 'fresh',
      year,
      klass: 'middle',
      yours: own[0],
      ready: readyIn(year, starters[0]!),
    };
  });
  const [aiming, setAiming] = useState(false);
  const pick = (change: Partial<Choice>) => {
    sound('pick');
    setChoice((c) => ({ ...c, ...change }));
  };
  const { way, klass, yours, ready } = choice;
  // The dial can run past many years a second. The model waits for it to slow down.
  const year = useSettled(choice.year, 130);
  // One model for every choice, so the phone changes in front of the player's eyes.
  const design = useMemo(() => ({ ...phoneOf({ ...choice, year }), id: 'start' }), [choice, year]);
  const name = nameOf(choice, designs);

  useRoom('start');
  const air = useRef<HTMLDivElement>(null);
  useAir(air);
  const model = usePhoneModel(design);
  const rested = useTurntable(model, viewFor(design, way === 'ready' && !aiming));

  const turnDial = (to: number) =>
    setChoice((c) => ({
      ...c,
      year: to,
      ready: c.way === 'ready' ? readyIn(to, c.ready) : c.ready,
    }));
  const change = (to: Way) => {
    sound('tap');
    setChoice((c) => ({ ...c, way: to, year: to === 'ready' ? c.ready.year : c.year }));
  };
  const leave = () => {
    sound('close');
    if (aiming) setAiming(false);
    else closeNewPhone();
  };
  useBack(leave);
  // Who it is for takes the place of what stood here, so say where the player is now.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (aiming) heading.current!.focus({ preventScroll: true });
  }, [aiming]);
  return (
    <div className="lab start" data-aiming={aiming || undefined}>
      <header className="start-bar">
        <IconButton
          label={aiming ? 'Back' : 'Back home'}
          icon={ArrowLeft}
          word="Back"
          onClick={leave}
        />
        <h1 ref={heading} tabIndex={-1}>
          {aiming ? 'Who is it for?' : 'A new phone'}
        </h1>
      </header>
      {aiming ? (
        <Chosen design={design} name={name} from={originOf(choice)} />
      ) : (
        <Era year={choice.year} />
      )}
      <div ref={air} className="start-air" />
      <YearDial
        value={choice.year}
        marks={way === 'ready' ? READY : way === 'yours' && yours ? new Set([yours.year]) : NONE}
        onChange={turnDial}
      />
      <HoldPhotos value={!rested}>
        <section
          className="lab-side start-side"
          aria-label={aiming ? 'Who it is for' : 'What to start from'}
        >
          {!aiming && (
            <div
              className="lab-pages"
              role="tablist"
              aria-label="Ways to begin"
              onKeyDown={(e) => groupKeys(e)}
            >
              {WAYS.filter((w) => w.id !== 'yours' || yours).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  role="tab"
                  data-item
                  aria-selected={w.id === way}
                  tabIndex={w.id === way ? 0 : -1}
                  onClick={() => change(w.id)}
                >
                  {w.label}
                </button>
              ))}
            </div>
          )}
          <div key={aiming ? 'aim' : way} className="lab-side-body">
            {aiming ? (
              <Aims value={design.aim} year={year} onPick={(aim) => pick({ aim })} />
            ) : way === 'fresh' ? (
              <Fresh {...{ year, klass, company }} onPick={(to) => pick({ klass: to })} />
            ) : way === 'yours' && yours ? (
              <Yours
                {...{ year, company }}
                designs={own}
                chosen={yours}
                onPick={(d) => pick({ yours: d })}
              />
            ) : (
              <Ready
                chosen={ready}
                company={company}
                onPick={(d) => pick({ ready: d, year: d.year })}
              />
            )}
          </div>
          <footer className="start-go">
            {aiming ? (
              <Button
                kind="primary"
                size="l"
                wide
                iconEnd={ArrowRight}
                onClick={() => {
                  sound('success');
                  startFrom(phoneOf(choice), name);
                }}
              >
                Take it to the lab
              </Button>
            ) : (
              <Button
                kind="primary"
                size="l"
                wide
                iconEnd={ArrowRight}
                onClick={() => {
                  sound('open');
                  setAiming(true);
                }}
              >
                Next: who is it for?
              </Button>
            )}
          </footer>
        </section>
      </HoldPhotos>
    </div>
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
