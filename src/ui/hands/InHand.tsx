import { ArrowLeft, House } from 'lucide-react';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useBack } from '../../app/back';
import { sound } from '../../audio';
import type { Found, HandTrial } from '../../business';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { IconButton } from '../kit';
import { useRoom } from '../lab/Backroom';
import { FoundDialog } from './FoundDialog';
import { Feelings } from './Feelings';
import { appFor, type Report } from './hold/apps';
import { Held } from './hold/Held';
import { homeKeys } from './hold/lie';
import type { Machine } from './hold/machine';
import './hands.css';

interface InHandProps {
  design: PhoneDesign;
  /** The test of one's own that is being done, or null for playing only. */
  trial: HandTrial | null;
  /** Whether Back leads to the bench of the test lab. */
  toBench: boolean;
  onDone(): void;
}

/** Milliseconds that a phone stands still when a bug has shown itself. */
const FROZEN = 1100;

/** A phone in the hand: the phone itself, what it feels like in figures, and what a test of it came to. */
export function InHand({ design, trial, toBench, onDone }: InHandProps) {
  useRoom(toBench ? 'testlab' : 'garage');
  const machine = useRef<Machine | null>(null);
  const [, again] = useReducer((n: number) => n + 1, 0);
  const [result, setResult] = useState<{ found: Found; report: Report } | null>(null);
  /** What the last thing came to that was done for its own sake. */
  const [last, setLast] = useState<Report | null>(null);
  /** The report that a found bug is waiting to be told with. */
  const wait = useRef(0);
  useEffect(() => () => clearTimeout(wait.current), []);
  useBack(onDone);

  const done = useCallback(
    (report: Report) => {
      const { tryOut, sawIt } = useGame.getState();
      if (toBench && report.app === 'measure') sawIt('nits', design.display.brightness);
      const found = trial && appFor(trial) === report.app ? tryOut(trial) : null;
      if (!found) return setLast(report);
      if (!found.bug) return setResult({ found, report });
      // It shows itself first, and is given its name afterwards.
      machine.current?.freeze(FROZEN);
      sound('error');
      wait.current = window.setTimeout(() => setResult({ found, report }), FROZEN);
    },
    [design, trial, toBench],
  );
  const at = machine.current?.at;
  const inside = at !== undefined && at !== 'lock' && at !== 'home' && at !== 'off';
  const says =
    trial === 'use' && at === 'lock'
      ? 'Pull the ribbon'
      : trial === 'use' && at === 'home'
        ? 'Now look at its papers: This phone'
        : last?.app === at
          ? last?.title
          : toBench && !trial
            ? 'Just to play'
            : '';
  return (
    <div className="hands" data-room={toBench ? 'lab' : 'garage'}>
      <Held
        design={design}
        first={trial && trial !== 'use' ? appFor(trial) : null}
        machine={machine}
        onChange={again}
        onDone={done}
      />
      <div className="hands-ways">
        <IconButton
          label={toBench ? 'Back to the bench' : 'Back'}
          icon={ArrowLeft}
          word={toBench ? 'Bench' : 'Back'}
          onClick={() => {
            sound('close');
            onDone();
          }}
        />
        {inside && !homeKeys(design).length && (
          <IconButton
            label="Home, the first page of the phone"
            icon={House}
            word="Home"
            onClick={() => {
              sound('tap');
              machine.current?.home();
            }}
          />
        )}
      </div>
      {machine.current && <Feelings design={design} machine={machine.current} />}
      {says && <p className="hands-says">{says}</p>}
      {result && <FoundDialog {...result} onClose={() => setResult(null)} onBench={onDone} />}
    </div>
  );
}
