import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useBack } from '../../../app/back';
import { buzz } from '../../../app/buzz';
import { useStudio, useSubject } from '../../../app/studio';
import { sound } from '../../../audio';
import {
  onTheRig,
  type Project,
  prototypePrice,
  type RigRun,
  type RigSetting,
  type RigTrial,
  SIDES_DOWN,
  spendable,
  yearToday,
} from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { calmMotion, useStable } from '../../kit/shared';
import { Button, IconButton } from '../../kit';
import { useRoom } from '../../lab/Backroom';
import '../../lab/lab.css';
import { dollars } from '../../project/costs';
import { usePhoneModel } from '../../usePhone';
import '../hands.css';
import { useAir } from '../useAir';
import { AirLayer } from './Air';
import { bendPlay } from './bend';
import { climatePlay } from './climate';
import { Dials, firstSetting, WhichSide } from './Dials';
import { dropPlay } from './drop';
import { Grip } from './Grip';
import { handFor } from './hand';
import { type Beat, type Play, Rig, type Stage, stillAir } from './play';
import './rig.css';
import { Reading } from './Reading';
import { Verdict } from './Verdict';
import { waterPlay } from './water';
import { wearPlay } from './wear';
import { ASKS } from './words';

const plays: Record<RigTrial, (stage: Stage) => Play> = {
  drop: dropPlay,
  water: waterPlay,
  bend: bendPlay,
  climate: climatePlay,
  wear: wearPlay,
};
const hear = (beat: Beat) => {
  sound(beat === 'gone' ? 'close' : beat);
  if (beat === 'crack' || beat === 'snap' || beat === 'thud') buzz('crash');
  if (beat === 'creak' || beat === 'click') buzz('key');
};
const nothingInTheAir = stillAir();

interface OnTheRigProps {
  design: PhoneDesign;
  project: Project;
  test: RigTrial;
  onDone(): void;
}

/**
 * One station of the rig: a prototype, what a hand does to it, and what is left of it. Whoever would rather not, or
 * sees no picture, dials an amount instead, and the machine does it.
 */
export function OnTheRig({ design, project, test, onDone }: OnTheRigProps) {
  useRoom('testlab');
  useBack(onDone);
  /** Every prototype is a new one, and nobody uses one twice. */
  const [attempt, setAttempt] = useState(0);
  const [setting, setSetting] = useState<RigSetting>(() => firstSetting(test, design));
  const [stage, setStage] = useState<'ready' | 'held' | 'running' | 'over'>('ready');
  const [dials, setDials] = useState(calmMotion);
  /** What came of it. It is known, paid and written down from the start, and told when the film is over. */
  const [run, setRun] = useState<RigRun | null>(null);
  const root = useAir();
  const business = useGame((s) => s.business)!;
  const price = prototypePrice(project);
  const poor = price > spendable(business, yearToday(business));

  const model = usePhoneModel(
    useMemo(() => ({ ...design, id: `${design.id}#${attempt}` }), [design, attempt]),
  );
  const { seed } = business;
  const rig = useMemo(
    () => model && new Rig(design, model, plays[test], (at) => onTheRig(design, seed, at)),
    [design, model, test, seed],
  );
  useSubject(rig, rig?.view);
  const { studio } = useStudio();
  const byHand = !dials && !!studio;

  /** Pays for the prototype and writes down what came of it. The film only tells it. */
  const settle = useStable((done: RigSetting, by: 'hand' | 'machine') => {
    const now = useGame.getState().runRig(done);
    if (!now) {
      rig?.rest();
      setStage('ready');
      return sound('error');
    }
    setSetting(done);
    setRun(now);
    if (!studio || !rig || calmMotion()) {
      // Without a film there is nothing to wait for: nobody could see it, or the player wants less movement.
      if (studio) rig?.finish(done, now.result);
      return tell(now);
    }
    if (by === 'hand') rig.after(done, now.result);
    else {
      studio.look(rig.view);
      rig.start(done, now.result);
    }
    return setStage('running');
  });
  const tell = useStable(({ result }: RigRun) => {
    setStage('over');
    sound(result.held ? 'success' : 'error');
  });
  useEffect(() => {
    if (!rig) return undefined;
    rig.onLook = (view) => studio?.look(view);
    rig.onBeat = hear;
    rig.onBroke = (at) => settle(at, 'hand');
    return () => {
      // Whoever leaves with a finger on it has still done what they did.
      const done = rig.letGo();
      if (done) useGame.getState().runRig(done);
      rig.dispose();
    };
  }, [rig, studio, settle]);
  useEffect(() => {
    if (rig && run) rig.onOver = () => tell(run);
  }, [rig, run, tell]);
  useEffect(() => {
    if (stage !== 'ready' || !rig) return;
    // In a hand it is lifted from the stone.
    rig.show(byHand && setting.test === 'drop' ? { ...setting, metres: 0 } : setting);
  }, [rig, setting, stage, byHand]);

  const grab = () => {
    const hand = handFor(test, setting.test === 'drop' ? setting.side : 'corner');
    sound('tap');
    rig?.grab(hand);
    setStage('held');
    return hand;
  };
  const lift = (how: 'lifted' | 'lost') => {
    // It has given way in the meantime, and that has been seen to.
    if (!rig?.isHeld) return;
    const done = rig.letGo();
    // A phone that the system snatched from the hand has not been dropped.
    if (done && !(how === 'lost' && test === 'drop')) return settle(done, 'hand');
    rig.rest();
    setStage('ready');
  };
  const turnRound = () => {
    if (setting.test !== 'drop') return;
    sound('pick');
    const next = (SIDES_DOWN.indexOf(setting.side) + 1) % SIDES_DOWN.length;
    setSetting({ ...setting, side: SIDES_DOWN[next]! });
  };
  const again = () => {
    sound('pick');
    setAttempt(attempt + 1);
    setStage('ready');
    setRun(null);
  };
  const { title, lead, hand, go: word } = ASKS[test];
  return (
    <div className="lab rig" ref={root} data-test={test}>
      <AirLayer
        air={rig?.air ?? nothingInTheAir}
        busy={stage === 'held' || stage === 'running' || test === 'water'}
      />
      <header className="lab-bar">
        <IconButton
          label="Back to the bench"
          icon={ArrowLeft}
          word="Bench"
          onClick={() => {
            sound('close');
            onDone();
          }}
        />
        <div>
          <h1 dir="auto">{design.name}</h1>
          <p className="figure">Prototype {attempt + 2}</p>
        </div>
      </header>
      <div className="lab-air" />
      {byHand && rig && (
        <Grip
          test={test}
          still={poor || (stage !== 'ready' && stage !== 'held')}
          shows={!poor && stage === 'ready'}
          onGrab={grab}
          onLift={lift}
          onTap={turnRound}
        />
      )}
      <section className="lab-side" aria-labelledby="rig-title" data-clear>
        {stage === 'over' && run ? (
          <Verdict
            {...run}
            {...{ design, project, setting, price, poor }}
            onAgain={again}
            onDone={onDone}
          />
        ) : (
          <>
            <header className="tries-top">
              <h2 id="rig-title">{title}</h2>
              <p>{lead}</p>
            </header>
            <div className="lab-side-body rig-body">
              {stage !== 'ready' && rig ? (
                <Reading rig={rig} first={setting} />
              ) : byHand ? (
                <>
                  <p className="rig-how">{hand}</p>
                  {setting.test === 'drop' && (
                    <WhichSide
                      side={setting.side}
                      onChange={(side) => setSetting({ ...setting, side })}
                    />
                  )}
                </>
              ) : (
                <Dials design={design} setting={setting} onChange={setSetting} />
              )}
            </div>
            <footer className="tries-foot">
              <p>{stage === 'ready' ? costs(poor, byHand, dollars(price)) : 'Nobody breathes.'}</p>
              {studio && stage === 'ready' && (
                <Button
                  onClick={() => {
                    sound('tap');
                    setDials(!dials);
                  }}
                >
                  {dials ? 'By hand' : 'Use the dials'}
                </Button>
              )}
              {!byHand && (
                <Button
                  kind="primary"
                  size="l"
                  disabled={stage !== 'ready' || poor}
                  onClick={() => settle(setting, 'machine')}
                >
                  {word}
                </Button>
              )}
            </footer>
          </>
        )}
      </section>
    </div>
  );
}

const costs = (poor: boolean, byHand: boolean, price: string) =>
  poor
    ? 'There is no money for a prototype.'
    : byHand
      ? `A prototype costs ${price}. Put back untouched, it costs nothing.`
      : `One prototype: ${price}.`;
