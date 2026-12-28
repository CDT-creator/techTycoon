import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import {
  type Business,
  inDays,
  mayBringUp,
  mayDevelop,
  progressOf,
  type StopId,
  waitsFor,
} from '../../business';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { STOPS } from '../home/garage/coming';
import { bringToToday, go } from '../home/garage/go';
import { StartDevelopment } from '../home/garage/StartDevelopment';
import { Button } from '../kit';
import { leaveAt } from '../lab/depths';
import { type ObjectId, objects } from '../lab/objects';
import { useWords } from '../project/useJob';

interface State {
  picture: ObjectId;
  title: string;
  says: string;
  /** The next step, where there is one to take from here. */
  step?: { label: string; run(): void };
}

const ANSWER: Record<StopId, string> = {
  prototype: 'Look at the prototype',
  lab: 'To the test lab',
  sample: 'Look at the sample',
  price: 'Set the price',
  plan: 'Plan the launch',
};

function onBench(business: Business): State {
  const project = business.project!;
  const { next, days, toLaunch } = progressOf({ business, project });
  const { waits } = project;
  const { picture, name } = STOPS[next];
  if (waits)
    return {
      picture,
      title: `${name} is waiting`,
      says: 'The clock stands still until then.',
      step: { label: ANSWER[waits], run: () => go({ name: waits }) },
    };
  const launch = `It comes out ${inDays(toLaunch)}`;
  return {
    picture: 'prototype',
    title: `On the bench, day ${business.day - project.began}`,
    says:
      next === 'launch'
        ? `${launch}, just as it was ordered.`
        : `Next: ${name.toLowerCase()}, ${inDays(days)}. ${launch}.`,
  };
}

function onShelf(design: PhoneDesign, business: Business | undefined, build: () => void): State {
  const { id } = design;
  if (design.stage !== 'locked')
    return {
      picture: 'drawing',
      title: 'A draft',
      says: 'Nobody has signed its sheet yet.',
      step: {
        label: 'Read the sheet',
        run: () => {
          leaveAt(id, 'sheet');
          go({ name: 'design', id });
        },
      },
    };
  if (!business)
    return { picture: 'sheet', title: 'Signed', says: 'The design is locked until you reopen it.' };
  const may = mayDevelop(design, business);
  if (may.ok)
    return {
      picture: 'sheet',
      title: 'Signed and ready',
      says: 'The bench is free.',
      step: { label: 'Build it', run: build },
    };
  const waits = waitsFor(design, business).length > 0;
  return {
    picture: waits ? 'hourglass' : 'sheet',
    title: waits ? 'A concept' : 'Signed',
    says: may.why,
    ...(may.cure === 'bringUp' &&
      mayBringUp(design, business) && {
        step: { label: 'Bring it up to today', run: () => bringToToday(design) },
      }),
  };
}

/** Whether the next step for a phone stands up here, and not among the buttons under it. */
export const leadsOn = (design: PhoneDesign, business: Business | undefined) =>
  design.stage === 'locked' &&
  !!(business?.project?.design === design.id
    ? business.project.waits
    : onShelf(design, business, () => {}).step);

/** What a phone is to the company just now, in two lines, and the next step for it. */
export function Standing({ design }: { design: PhoneDesign }) {
  const business = useGame((s) => s.business);
  const [building, setBuilding] = useState(false);
  const words = useWords();
  const { picture, title, says, step } =
    business?.project?.design === design.id
      ? onBench(business)
      : onShelf(design, business, () => setBuilding(true));
  return (
    <section className="device-standing" aria-label="Where it stands">
      <img src={objects[picture]} alt="" />
      <div>
        <h2>{title}</h2>
        <p>{words(says)}</p>
      </div>
      {step && (
        <Button
          kind={design.stage === 'locked' ? 'primary' : 'quiet'}
          size="s"
          iconEnd={ArrowRight}
          onClick={step.run}
        >
          {step.label}
        </Button>
      )}
      {building && business && (
        <StartDevelopment design={design} business={business} onClose={() => setBuilding(false)} />
      )}
    </section>
  );
}
