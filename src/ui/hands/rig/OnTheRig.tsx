import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useBack } from '../../../app/back';
import { useStudio, useSubject } from '../../../app/studio';
import { sound } from '../../../audio';
import {
  type Project,
  prototypePrice,
  type RigRun,
  type RigSetting,
  type RigTrial,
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
import { Dials, firstSetting } from './Dials';
import { dropPlay } from './drop';
import { type Beat, type Play, Rig, type Stage, stillAir } from './play';
import './rig.css';
import { Running } from './Running';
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
const hear = (beat: Beat) => sound(beat === 'gone' ? 'close' : beat);
const nothingInTheAir = stillAir();

interface OnTheRigProps {
  design: PhoneDesign;
  project: Project;
  test: RigTrial;
  onDone(): void;
}

/** One station of the rig: a dial, a prototype, and what is left of it. */
export function OnTheRig({ design, project, test, onDone }: OnTheRigProps) {
  useRoom('testlab');
  useBack(onDone);
  /** Every prototype is a new one, and nobody uses one twice. */
  const [attempt, setAttempt] = useState(0);
  const [setting, setSetting] = useState<RigSetting>(() => firstSetting(test, design));
  const [stage, setStage] = useState<'dial' | 'running' | 'over'>('dial');
  /** What came of it. It is known, paid and written down from the start, and told when the film is over. */
  const [run, setRun] = useState<RigRun | null>(null);
  const root = useAir();
  const business = useGame((s) => s.business)!;
  const price = prototypePrice(project);
  const poor = price > spendable(business, yearToday(business));

  const model = usePhoneModel(
    useMemo(() => ({ ...design, id: `${design.id}#${attempt}` }), [design, attempt]),
  );
  const rig = useMemo(() => model && new Rig(design, model, plays[test]), [design, model, test]);
  useEffect(() => () => rig?.dispose(), [rig]);
  useSubject(rig, rig?.view);
  const { studio } = useStudio();
  useEffect(() => {
    if (!rig) return;
    rig.onLook = (view) => studio?.look(view);
    rig.rest(setting);
  }, [rig, studio, setting]);

  const tell = useStable(({ result }: RigRun) => {
    setStage('over');
    sound(result.held ? 'success' : 'error');
  });
  useEffect(() => {
    if (stage !== 'running' || !run || !rig) return;
    rig.onBeat = hear;
    rig.onOver = () => tell(run);
    rig.start(setting, run.result);
  }, [stage, run, rig, setting, tell]);

  const go = () => {
    const now = useGame.getState().runRig(setting);
    if (!now) return sound('error');
    setRun(now);
    if (studio && rig && !calmMotion()) {
      studio.look(rig.view);
      return setStage('running');
    }
    // Without a film there is nothing to wait for: nobody could see it, or the player wants less movement.
    if (studio) rig?.finish(setting, now.result);
    return tell(now);
  };
  const again = () => {
    sound('pick');
    setAttempt(attempt + 1);
    setStage('dial');
    setRun(null);
  };
  const { title, lead, go: word } = ASKS[test];
  return (
    <div className="lab rig" ref={root} data-test={test}>
      <AirLayer air={rig?.air ?? nothingInTheAir} busy={stage === 'running'} />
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
              {stage === 'dial' ? (
                <Dials design={design} setting={setting} onChange={setSetting} />
              ) : (
                <Running setting={setting} />
              )}
            </div>
            <footer className="tries-foot">
              <p>
                {stage === 'dial'
                  ? poor
                    ? 'There is no money for a prototype.'
                    : `One prototype, built by hand: ${dollars(price)}.`
                  : 'Nobody breathes.'}
              </p>
              <Button kind="primary" size="l" disabled={stage !== 'dial' || poor} onClick={go}>
                {word}
              </Button>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}
