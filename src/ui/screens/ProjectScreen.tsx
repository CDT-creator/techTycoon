import { type ComponentType, useState } from 'react';
import type { Job, StopId } from '../../business';
import { useGame } from '../../state/store';
import { Button, Empty } from '../kit';
import { type StopProps, useJob } from '../project';
import { LabStop } from '../project/Lab';
import { PlanStop } from '../project/Plan';
import { PriceStop } from '../project/Price';
import { PrototypeStop } from '../project/Prototype';
import { SampleStop } from '../project/Sample';

/** The question of each stop, by its name. */
const questions: Record<StopId, ComponentType<StopProps>> = {
  prototype: PrototypeStop,
  lab: LabStop,
  sample: SampleStop,
  price: PriceStop,
  plan: PlanStop,
};

/** Whether a stop may be looked at. The price stays open until the order. */
const open = ({ project }: Job, stop: StopId) =>
  project.waits === stop || (stop === 'price' && project.waits === 'plan');

/** A stop on the way to the launch: one question about the phone on the bench. */
export function ProjectScreen({ stop }: { stop: StopId }) {
  const now = useJob();
  const job = now && open(now, stop) ? now : null;
  // Once it is answered the question stays as it was until the garage is back, or it would flash away.
  const [last, setLast] = useState(job);
  if (job && job !== last) setLast(job);
  const Question = questions[stop];
  return last ? <Question job={last} /> : <Nothing />;
}

function Nothing() {
  const goHome = () => useGame.setState({ stack: [{ name: 'home' }] });
  return (
    <div className="lab-gone">
      <Empty
        title="Nothing waits for an answer"
        action={<Button onClick={goHome}>Back to the garage</Button>}
      >
        The work goes on.
      </Empty>
    </div>
  );
}
