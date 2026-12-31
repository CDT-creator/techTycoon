import { ArrowLeft, Hand } from 'lucide-react';
import { useState } from 'react';
import { useSubject } from '../../app/studio';
import { sound } from '../../audio';
import {
  bugsIn,
  EACH_ROUND,
  HAND_TRIALS,
  onRig,
  type Project,
  prototypePrice,
  RIG_TRIALS,
  spendable,
  suspicions,
  type TrialId,
  trialFor,
  trialsLeft,
  trialsOf,
  yearToday,
} from '../../business';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Button, IconButton } from '../kit';
import { useRoom } from '../lab/Backroom';
import '../lab/lab.css';
import { dollars } from '../project/costs';
import { usePhoneModel } from '../usePhone';
import './hands.css';
import { rigShut } from './rigDoor';
import { NOTHING, TrialCard } from './TrialCard';
import { useAir } from './useAir';
import { factFor, newIn, TRIAL_WORDS, WORRY } from './words';

interface BenchProps {
  design: PhoneDesign;
  /** The work on this phone, in the lab or later. */
  project: Project;
  onDone(): void;
  onHold(): void;
  onTry(id: TrialId): void;
}

/** The table in the test lab: the phone to pick up, and the tests of one's own that are left in this round. */
export function Bench({ design, project, onDone, onHold, onTry }: BenchProps) {
  useRoom('testlab');
  const business = useGame((s) => s.business)!;
  const model = usePhoneModel(design);
  useSubject(model, model?.viewOf('whole'));
  const air = useAir();
  const left = trialsLeft(project);
  const { done, finds, found } = trialsOf(project);
  const sides = suspicions({ project, design });
  const [picked, setPicked] = useState<TrialId | null>(null);
  const price = prototypePrice(project);
  const poor = price > spendable(business, yearToday(business));
  const inLab = project.waits === 'lab';
  const shut = rigShut(project);
  const chosen = shut ? null : picked;
  /** The bug that was found with a test of this round, if one was. */
  const bugOf = (id: TrialId) =>
    bugsIn(found.slice(found.length - finds), design).find((b) => trialFor(b.id) === id)?.name;

  const worryOf = (id: TrialId) => sides.find((s) => s.trial === id)!.worry;
  const card = (id: TrialId) => (
    <TrialCard
      key={id}
      id={id}
      worry={inLab && !shut ? worryOf(id) : null}
      chosen={chosen === id}
      result={done.includes(id) ? (bugOf(id) ?? NOTHING) : null}
      shut={shut}
      onPick={() => {
        sound('pick');
        setPicked(chosen === id ? null : id);
      }}
    />
  );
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
      <div className="tries-hold">
        <Button icon={Hand} onClick={onHold}>
          Pick it up
        </Button>
        <small>Just to play. It uses no test.</small>
      </div>
      <section className="lab-side" aria-labelledby="tries-title" data-clear>
        <header className="tries-top">
          <h2 id="tries-title">{titleOf(inLab, shut)}</h2>
          {inLab && <Left left={left} />}
          <p>
            <Lead design={design} inLab={inLab} shut={shut} />
          </p>
        </header>
        <div className="lab-side-body tries-body">
          <h3>In your hand</h3>
          <div className="tries-grid">{HAND_TRIALS.map(card)}</div>
          <h3>
            On the rig <small>{shut ? 'closed' : `One prototype each, ${dollars(price)}`}</small>
          </h3>
          <div className="tries-grid">{RIG_TRIALS.map(card)}</div>
        </div>
        {chosen && (
          <Foot
            id={chosen}
            fact={factFor(chosen, design)}
            says={
              !inLab
                ? ''
                : !done.includes(chosen)
                  ? `${WORRY[worryOf(chosen)]} ${uses(left)}`
                  : onRig(chosen)
                    ? 'No bug is looked for here again. It only shows how much the phone takes.'
                    : 'You looked here in this round already.'
            }
            poor={poor}
            // On the rig a second prototype still shows something. In the hand there is nothing new to see.
            over={inLab && done.includes(chosen) && !onRig(chosen)}
            onTry={onTry}
          />
        )}
      </section>
    </div>
  );
}

const titleOf = (inLab: boolean, shut: boolean) =>
  shut ? 'No test is left in this round' : inLab ? 'Four tests of your own' : 'Try it all the same';
const uses = (left: number) =>
  left === 1 ? 'It uses the last of your tests.' : `It uses one of your ${left} tests.`;

/** What this table is for today, and what the marks on the cards mean. */
function Lead({ design, inLab, shut }: { design: PhoneDesign; inLab: boolean; shut: boolean }) {
  if (shut)
    return 'The rig is closed. It opens again with the next round, or when the phone leaves the lab.';
  if (!inLab)
    return 'The lab is done with it, and mends nothing more. What you see still counts for the box.';
  const news = newIn(design);
  return (
    <>
      What they find is mended, two at most.{' '}
      <span className="tries-key">
        <i />
        <i />
        <i /> More orange dots, more that can go wrong.
      </span>
      {news && ` New to everybody: ${news}.`}
    </>
  );
}

/** The tests that are left, as slips to tear off, so that nobody takes them for the dots on the cards. */
function Left({ left }: { left: number }) {
  return (
    <span className="tries-left" aria-label={`${left} left`}>
      {Array.from({ length: EACH_ROUND }, (_, i) => (
        <i key={i} data-used={i >= left || undefined} />
      ))}
      <b className="figure">{left} left</b>
    </span>
  );
}

interface FootProps {
  id: TrialId;
  /** Something about this phone that speaks for the test, or against it. */
  fact: string;
  says: string;
  /** There is no money for a prototype. */
  poor: boolean;
  /** It has nothing new to show. */
  over: boolean;
  onTry(id: TrialId): void;
}
function Foot({ id, fact, says, poor, over, onTry }: FootProps) {
  const short = onRig(id) && poor;
  return (
    <footer className="tries-foot">
      <p>
        <b>{fact}.</b> {says}
      </p>
      {!over && (
        <Button
          kind="primary"
          disabled={short}
          onClick={() => {
            sound('open');
            onTry(id);
          }}
        >
          {short ? 'No money for a prototype' : TRIAL_WORDS[id].go}
        </Button>
      )}
    </footer>
  );
}
