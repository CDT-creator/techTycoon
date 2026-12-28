import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useBack } from '../../../app/back';
import { sound } from '../../../audio';
import { shelvesToday, yearToday } from '../../../business';
import { starters } from '../../../design/presets';
import { LAST_YEAR } from '../../../design/years';
import { useGame } from '../../../state/store';
import { Button, IconButton } from '../../kit';
import { groupKeys } from '../../kit/shared';
import { useRoom } from '../../lab/Backroom';
import '../../lab/lab.css';
import { usePhoneModel } from '../../usePhone';
import { HoldPhotos } from '../Photo';
import { closeNewPhone, startFrom } from '../starting';
import { useAir } from '../useAir';
import { useSettled } from '../useSettled';
import { useTurntable } from '../useTurntable';
import { Aims } from './Aims';
import { buildable, type Choice, nameOf, originOf, phoneOf, readyIn, type Way } from './choice';
import { Door } from './Door';
import { Chosen, Era } from './Era';
import './start.css';
import { standingView } from './view';
import { Fresh, Ready, Yours } from './Ways';
import { YearDial } from './YearDial';

const WAYS: { id: Way; label: string }[] = [
  { id: 'fresh', label: 'By class' },
  { id: 'yours', label: 'From yours' },
  { id: 'ready', label: 'Ready-made' },
];
const NONE = new Set<number>();
const READY = new Set(starters.map((d) => d.year));
/** How far ahead the dial stands when somebody comes through the door. */
const AHEAD = 3;

/**
 * What a new phone starts from, and who it is for. It is a phone of today, drawn from what lies in the shops
 * this morning. Behind a small door is the other kind: a concept of any year, with everything that year has.
 */
export function NewPhone() {
  const company = useGame((s) => s.company);
  const designs = useGame((s) => s.designs);
  const business = useGame((s) => s.business!);
  const now = yearToday(business);
  const { day: morning } = shelvesToday(business);
  const own = useMemo(() => designs.toSorted((a, b) => b.updatedAt - a.updatedAt), [designs]);
  const today = useMemo(() => buildable(starters, business), [business]);
  const [concept, setConcept] = useState(false);
  const [choice, setChoice] = useState<Choice>(() => ({
    way: 'fresh',
    year: now,
    klass: 'middle',
    yours: own[0],
    ready: today.at(-1) ?? starters[0]!,
  }));
  const [aiming, setAiming] = useState(false);
  const { way, klass, yours, ready } = choice;
  // The dial can run past many years a second. The model waits for it to slow down.
  const year = useSettled(choice.year, 130);
  const day = concept ? undefined : morning;
  // One model for every choice, so the phone changes in front of the player's eyes.
  const design = useMemo(
    () => ({ ...phoneOf({ ...choice, year, day }), id: 'start' }),
    [choice, year, day],
  );
  const name = nameOf(choice, designs);

  useRoom(concept ? 'software' : 'start');
  const air = useRef<HTMLDivElement>(null);
  useAir(air);
  const model = usePhoneModel(design);
  const rested = useTurntable(model, standingView(design, way === 'ready' && !aiming));

  const pick = (change: Partial<Choice>) => {
    sound('pick');
    setChoice((c) => ({ ...c, ...change }));
  };
  const turnDial = (to: number) =>
    setChoice((c) => ({
      ...c,
      year: to,
      ready: c.way === 'ready' ? readyIn(to, c.ready) : c.ready,
    }));
  const change = (to: Way) => {
    sound('tap');
    setChoice((c) => ({
      ...c,
      way: to,
      year: concept && to === 'ready' ? c.ready.year : c.year,
    }));
  };
  const throughTheDoor = () => {
    setConcept(true);
    setChoice((c) => ({ ...c, way: 'fresh', year: Math.min(LAST_YEAR, now + AHEAD) }));
  };
  const leave = () => {
    sound('close');
    if (aiming) return setAiming(false);
    if (!concept) return closeNewPhone();
    setConcept(false);
    setChoice((c) => ({ ...c, way: 'fresh', year: now, ready: today.at(-1) ?? c.ready }));
  };
  useBack(leave);
  // Who it is for takes the place of what stood here, so say where the player is now.
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (aiming || concept) heading.current!.focus({ preventScroll: true });
  }, [aiming, concept]);
  const ways = WAYS.filter((w) =>
    w.id === 'yours' ? !!yours : w.id === 'ready' ? concept || today.length > 0 : true,
  );
  return (
    <div
      className="lab start"
      data-aiming={aiming || undefined}
      data-concept={concept || undefined}
    >
      <header className="start-bar">
        <IconButton
          label={aiming || concept ? 'Back' : 'Back home'}
          icon={ArrowLeft}
          word="Back"
          onClick={leave}
        />
        <h1 ref={heading} tabIndex={-1}>
          {aiming ? 'Who is it for?' : concept ? 'A concept phone' : 'A new phone'}
        </h1>
      </header>
      {aiming ? (
        <Chosen design={design} name={name} from={originOf(choice)} />
      ) : (
        <Era year={choice.year} day={day} />
      )}
      <div ref={air} className="start-air" />
      {concept ? (
        <YearDial
          value={choice.year}
          marks={way === 'ready' ? READY : way === 'yours' && yours ? new Set([yours.year]) : NONE}
          onChange={turnDial}
        />
      ) : (
        !aiming && <Door onOpen={throughTheDoor} />
      )}
      <HoldPhotos value={!rested}>
        <section
          className="lab-side start-side"
          aria-label={aiming ? 'Who it is for' : 'What to start from'}
        >
          {!aiming && ways.length > 1 && (
            <div
              className="lab-pages"
              role="tablist"
              aria-label="Ways to begin"
              onKeyDown={(e) => groupKeys(e)}
            >
              {ways.map((w) => (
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
          <div key={`${concept} ${aiming ? 'aim' : way}`} className="lab-side-body">
            {aiming ? (
              <Aims value={design.aim} year={year} onPick={(aim) => pick({ aim })} />
            ) : way === 'fresh' ? (
              <Fresh {...{ year, day, klass, company }} onPick={(to) => pick({ klass: to })} />
            ) : way === 'yours' && yours ? (
              <Yours
                {...{ year, company }}
                designs={own}
                chosen={yours}
                onPick={(d) => pick({ yours: d })}
              />
            ) : (
              <Ready
                phones={concept ? starters : today}
                chosen={ready}
                company={company}
                onPick={(d) => pick(concept ? { ready: d, year: d.year } : { ready: d })}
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
                  startFrom(phoneOf({ ...choice, day }), name, concept);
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
