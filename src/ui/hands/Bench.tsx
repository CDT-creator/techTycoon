import { ArrowLeft, Check, Hand } from 'lucide-react';
import { useState } from 'react';
import { useSubject } from '../../app/studio';
import { sound } from '../../audio';
import {
  bugsIn,
  EACH_ROUND,
  HAND_TRIALS,
  MOST_FINDS,
  prototypePrice,
  RIG_TRIALS,
  type Suspicion,
  suspicions,
  type TrialId,
  trialFor,
  trialsLeft,
  trialsOf,
  yearToday,
  spendable,
} from '../../business';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Button, IconButton, Icon } from '../kit';
import { useRoom } from '../lab/Backroom';
import '../lab/lab.css';
import { objects } from '../lab/objects';
import { dollars } from '../project/costs';
import { usePhoneModel } from '../usePhone';
import './hands.css';
import { useAir } from './useAir';
import { factFor, newIn, TRIAL_WORDS } from './words';

interface BenchProps {
  design: PhoneDesign;
  onDone(): void;
  onHold(): void;
  onTry(id: TrialId): void;
}

/** Something about a side is new, thin, hot or fancy: said in marks, and never in a hint. */
const WORRY = ['', 'Less can go wrong here', 'As much as elsewhere', 'More can go wrong here'];

/** The table in the test lab: the phone to pick up, and the tests of one's own that are left in this round. */
export function Bench({ design, onDone, onHold, onTry }: BenchProps) {
  useRoom('testlab');
  const business = useGame((s) => s.business)!;
  const project = business.project!;
  const model = usePhoneModel(design);
  useSubject(model, model?.viewOf('whole'));
  const air = useAir();
  const left = trialsLeft(project);
  const { done, finds, found } = trialsOf(project);
  const sides = suspicions({ project, design });
  const [chosen, setChosen] = useState<TrialId | null>(null);
  const news = newIn(design);
  const price = prototypePrice(project);
  const poor = price > spendable(business, yearToday(business));
  const inLab = project.waits === 'lab';
  /** The bug that was found with a test of this round, if one was. */
  const bugOf = (id: TrialId) =>
    bugsIn(found.slice(found.length - finds), design).find((b) => trialFor(b.id) === id)?.name;

  const card = (id: TrialId) => (
    <TrialCard
      key={id}
      id={id}
      side={sides.find((s) => s.trial === id)!}
      chosen={chosen === id}
      result={done.includes(id) ? (bugOf(id) ?? 'Nothing here') : null}
      onPick={() => {
        sound('pick');
        setChosen(chosen === id ? null : id);
      }}
    />
  );
  const rig = chosen !== null && RIG_TRIALS.includes(chosen as (typeof RIG_TRIALS)[number]);
  const again = chosen !== null && done.includes(chosen);
  const spends = inLab && left > 0 && !again;
  return (
    <div className="lab tries" ref={air}>
      <header className="lab-bar">
        <IconButton label="Back" icon={ArrowLeft} word="Back" onClick={onDone} />
        <div>
          <h1 dir="auto">{design.name}</h1>
          <p className="figure">Prototype</p>
        </div>
      </header>
      <div className="lab-air" />
      <Button className="tries-hold" size="l" kind="primary" icon={Hand} onClick={onHold}>
        Pick it up
      </Button>
      <section className="lab-side" aria-labelledby="tries-title" data-clear>
        <header className="tries-top">
          <h2 id="tries-title">{inLab ? 'Four tests of your own' : 'Try it all the same'}</h2>
          {inLab && <Left left={left} finds={finds} />}
          <p>
            {inLab
              ? 'Each looks at one side of it. What they find is mended, two at most.'
              : 'The lab is done with it. What you see still counts for the box.'}
            {news && ` New to everybody: ${news}.`}
          </p>
        </header>
        <div className="lab-side-body tries-body">
          <h3>In your hand</h3>
          <div className="tries-grid">{HAND_TRIALS.map(card)}</div>
          <h3>
            On the rig <small>One prototype each, {dollars(price)}</small>
          </h3>
          <div className="tries-grid">{RIG_TRIALS.map(card)}</div>
        </div>
        {chosen && (
          <footer className="tries-foot">
            <p>
              <b>{factFor(chosen, design)}.</b>{' '}
              {again
                ? 'You looked here in this round already, so this is only for fun.'
                : spends
                  ? `Uses one of your ${left === 1 ? 'tests, the last one' : `${left} tests`}.`
                  : inLab
                    ? 'No test is left in this round, so this is only for fun.'
                    : ''}
            </p>
            <Button
              kind="primary"
              disabled={rig && poor}
              onClick={() => {
                sound('open');
                onTry(chosen);
              }}
            >
              {rig && poor ? 'No money for a prototype' : TRIAL_WORDS[chosen].go}
            </Button>
          </footer>
        )}
      </section>
    </div>
  );
}

function Left({ left, finds }: { left: number; finds: number }) {
  return (
    <span className="tries-left" aria-label={`${left} left, ${finds} of ${MOST_FINDS} found`}>
      {Array.from({ length: EACH_ROUND }, (_, i) => (
        <i key={i} data-used={i >= left || undefined} />
      ))}
      <b className="figure">{left} left</b>
    </span>
  );
}

interface TrialCardProps {
  id: TrialId;
  side: Suspicion;
  chosen: boolean;
  /** What came of it in this round, or null when it has not been done. */
  result: string | null;
  onPick(): void;
}
function TrialCard({ id, side, chosen, result, onPick }: TrialCardProps) {
  const { name, looks, picture } = TRIAL_WORDS[id];
  const found = result !== null && result !== 'Nothing here';
  return (
    <button
      type="button"
      className="trial"
      aria-pressed={chosen}
      data-done={result !== null || undefined}
      onClick={onPick}
    >
      <img src={found ? objects.bug : objects[picture]} alt="" />
      <span>
        <b>{name}</b>
        <small>{result ?? looks}</small>
      </span>
      {result === null ? (
        <em aria-label={WORRY[side.worry]}>
          {[1, 2, 3].map((n) => (
            <i key={n} data-on={n <= side.worry || undefined} />
          ))}
        </em>
      ) : (
        <Icon of={Check} size={16} />
      )}
    </button>
  );
}
