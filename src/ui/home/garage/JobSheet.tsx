import { ArrowRight, Check } from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { sound } from '../../../audio';
import {
  type Cents,
  dateOn,
  type Job,
  type PaymentKind,
  paymentName,
  progressOf,
  shortDate,
  type StopId,
  totalOf,
} from '../../../business';
import { useGame } from '../../../state/store';
import { Button, Dialog, Icon } from '../../kit';
import { objects } from '../../lab/objects';
import { dollars } from '../../project/costs';
import { answersOf } from './answers';
import { STOPS } from './coming';
import { go } from './go';
import './job.css';
import { HERE, inDays } from './words';

interface JobSheetProps {
  job: Job;
  onClose(): void;
}

/** The phone on the bench on one page: how far it is, what was decided, what it cost, and the way out. */
export function JobSheet({ job, onClose }: JobSheetProps) {
  const { business, project, design } = job;
  const { waits, stops } = project;
  const { next, days, toLaunch, share } = progressOf(job);
  const diary = useGame((s) => s.diary);
  const answers = answersOf(job, diary);
  const dayOf = (id: StopId | 'launch') => shortDate(dateOn(business.opened, stops[id]));
  return (
    <Dialog
      open
      title={design.name}
      onClose={onClose}
      actions={
        waits && (
          <Button
            kind="primary"
            wide
            iconEnd={ArrowRight}
            onClick={() => {
              onClose();
              go({ name: waits });
            }}
          >
            {STOPS[waits].name}: answer now
          </Button>
        )
      }
    >
      <div className="job">
        <p className="job-says">
          {waits ? `${HERE[waits]}.` : `${STOPS[next].name} ${inDays(days)}.`} On sale{' '}
          {inDays(toLaunch)}, on {dayOf('launch')}.
          <i style={{ '--share': share } as CSSProperties} />
        </p>
        <ol className="job-way" aria-label="The way to the shops">
          {(Object.keys(STOPS) as (StopId | 'launch')[]).map((id) => {
            const done = stops[id] <= business.day && waits !== id;
            return (
              <li key={id} data-done={done || undefined} data-now={id === next || undefined}>
                <img src={objects[STOPS[id].picture]} alt="" />
                <b>{STOPS[id].name}</b>
                <small className="figure">{dayOf(id)}</small>
                {done && <Icon of={Check} size={15} />}
                {done && answers[id] && <span>{answers[id]}</span>}
              </li>
            );
          })}
        </ol>
        <div className="job-side">
          <Costs job={job} />
          {!project.order && <Shelve name={design.name} onDone={onClose} />}
        </div>
      </div>
    </Dialog>
  );
}

function Costs({ job: { project } }: { job: Job }) {
  const costs = Object.entries(project.sums) as [PaymentKind, Cents][];
  return (
    <section>
      <h3>Spent so far</h3>
      {costs.length ? (
        <dl className="office-lines">
          {costs.map(([kind, sum]) => (
            <div key={kind}>
              <dt>{paymentName(kind)}</dt>
              <dd className="figure">{dollars(-sum)}</dd>
            </div>
          ))}
          <div data-total>
            <dt>In all</dt>
            <dd className="figure">{dollars(-totalOf(project.sums))}</dd>
          </div>
        </dl>
      ) : (
        <p className="k-hint">Nothing yet. The first bill comes from the test lab.</p>
      )}
    </section>
  );
}

/** Giving a project up. Asked twice, because the money stays spent. */
function Shelve({ name, onDone }: { name: string; onDone(): void }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <Button
        size="s"
        onClick={() => {
          sound('tap');
          setAsking(true);
        }}
      >
        Shelve the project
      </Button>
    );
  return (
    <div className="job-shelve">
      <p>{name} goes back on the shelf, still signed. What was spent is spent.</p>
      <Button
        size="s"
        kind="danger"
        onClick={() => {
          sound('close');
          useGame.getState().shelve();
          onDone();
        }}
      >
        Yes, shelve it
      </Button>
    </div>
  );
}
