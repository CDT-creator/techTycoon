import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { sound } from '../../../audio';
import { type Business, dateText, progressOf, standingOf, today } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { Button, Dialog, Icon } from '../../kit';
import { objects } from '../../lab/objects';
import { dollars } from '../../project/costs';
import { RecapDialog } from '../RecapDialog';
import { lately } from '../recap';
import { putOnBench } from '../starting';
import { STOPS } from './coming';
import { type Going, goingOn } from './goingOn';
import type { Next } from './next';
import { HERE, inDays, wordsFor } from './words';
import './welcome.css';

/** The visit that was greeted already, by when the one before it ended. */
let greeted = 0;
/** Links there is room for. */
const MOST = 3;

/** After a break: where you are, what you did last and what waits. The clock stands until this is closed. */
export function WelcomeBack({ next }: { next: Next }) {
  const founder = useGame((s) => s.company?.founder ?? '');
  const company = useGame((s) => s.company);
  const business = useGame((s) => s.business!);
  const designs = useGame((s) => s.designs);
  const diary = useGame((s) => s.diary);
  const previousVisit = useGame((s) => s.previousVisit);
  const [closed, setClosed] = useState(false);
  const [reading, setReading] = useState(false);
  const last = useMemo(
    () => (greeted === previousVisit ? null : lately(diary, designs, previousVisit, Date.now())),
    // Only once for each visit, whatever is done in it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [previousVisit],
  );
  if (!last || closed) return null;
  const close = () => {
    greeted = previousVisit;
    setClosed(true);
    setReading(false);
  };
  const { small, large } = wordsFor(next, business);
  return (
    <>
      <Dialog
        open={!reading}
        title={`Welcome back, ${founder}`}
        onClose={close}
        actions={
          <Button kind="primary" wide iconEnd={ArrowRight} onClick={close}>
            To the garage
          </Button>
        }
      >
        <div className="welcome-back">
          <section>
            <h3>Where you are</h3>
            <Where business={business} designs={designs} />
          </section>
          <section>
            <h3>What you did last</h3>
            <p>{last.text}</p>
            <button
              type="button"
              className="welcome-link"
              onClick={() => {
                sound('open');
                setReading(true);
              }}
            >
              See it all
            </button>
          </section>
          <section>
            <h3>What waits</h3>
            <ul>
              <li>
                <button type="button" onClick={close}>
                  <b dir="auto">{large}</b>
                  <span>{small}</span>
                </button>
              </li>
              {waitingToo(business, designs, next).map(({ design, text }) => (
                <li key={design.id}>
                  <button
                    type="button"
                    onClick={() => {
                      sound('pick');
                      putOnBench(design.id);
                      close();
                    }}
                  >
                    <b dir="auto">{design.name}</b>
                    <span>{text}</span>
                    <Icon of={ArrowRight} size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Dialog>
      <RecapDialog
        open={reading}
        groups={last.groups}
        designs={designs}
        company={company}
        onOpen={(design) => {
          sound('pick');
          putOnBench(design.id);
          close();
        }}
        onClose={() => setReading(false)}
      />
    </>
  );
}

function Where({ business, designs }: { business: Business; designs: PhoneDesign[] }) {
  const { project } = business;
  const job = project && designs.find((d) => d.id === project.design);
  const progress = project && progressOf({ business, project });
  const sales = goingOn(business, designs).filter(
    (g): g is Extract<Going, { kind: 'sale' }> => g.kind === 'sale',
  );
  return (
    <ul className="welcome-where">
      <li>
        <img src={objects.calendar} alt="" />
        <b className="figure">{dateText(today(business))}</b>
      </li>
      <li>
        <img src={objects.cash} alt="" />
        <b className="figure">{dollars(business.money.cash)}</b>
      </li>
      <li>
        <img src={objects[job ? STOPS[progress!.next].picture : 'prototype']} alt="" />
        <span>
          {job
            ? `${job.name} is on the bench. ${
                project.waits
                  ? HERE[project.waits]
                  : `${STOPS[progress!.next].name} ${inDays(progress!.days)}`
              }.`
            : 'The bench is free.'}
        </span>
      </li>
      {sales.slice(0, 1).map(({ design, pulse }) => (
        <li key={design.id}>
          <img src={objects.shop} alt="" />
          <span>
            {design.name} is in the shops, {pulse.stock.toLocaleString('en-GB')} left.
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Phones that could go on as well, besides the one the next step is about. */
function waitingToo(business: Business, designs: PhoneDesign[], next: Next) {
  const now = 'design' in next ? next.design : undefined;
  const words = { draft: 'still being drawn', signed: 'signed, not built', ready: 'can be built' };
  return designs
    .filter((d) => d !== now)
    .toSorted((a, b) => b.updatedAt - a.updatedAt)
    .flatMap((design) => {
      const text = words[standingOf(design, business) as keyof typeof words];
      return text ? [{ design, text }] : [];
    })
    .slice(0, MOST - 1);
}
