import { useLayoutEffect, useMemo, useRef } from 'react';
import { buyerBy } from '../../design/buyers';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { Photo } from '../home/Photo';
import '../lab/sheet/dialogs.css';
import { Face } from '../lab/sheet/Face';
import { dollars } from '../lab/sheet/people';
import { Dialog, measure } from '../kit';
import { centreIn, groupKeys, useEdges } from '../kit/shared';
import { figuresOf } from './figures';

interface StarterDialogProps {
  /** Those that may be chosen. There is at least one. */
  ready: readonly PhoneDesign[];
  /** Opens at the ones closest to this year. */
  year: number;
  onPick(starter: PhoneDesign): void;
  onClose(): void;
}

/** Ready-made phones on one long shelf. */
export function StarterDialog({ ready, year, onPick, onClose }: StarterDialogProps) {
  const company = useGame((s) => s.company);
  const row = useRef<HTMLDivElement>(null);
  useEdges(row);
  const shelf = useMemo(() => ready.toSorted((a, b) => a.year - b.year), [ready]);
  const nearest = shelf.reduce((a, b) =>
    Math.abs(b.year - year) < Math.abs(a.year - year) ? b : a,
  );
  useLayoutEffect(() => {
    const at = row.current!.querySelector<HTMLElement>('[data-near]');
    if (at) centreIn(row.current!, at, false);
  }, []);
  return (
    <Dialog open title="Start from a ready-made phone" onClose={onClose}>
      <div
        ref={row}
        className="shelf k-scroller"
        role="group"
        aria-label="Ready-made phones"
        onKeyDown={(e) => groupKeys(e, false)}
      >
        {shelf.map((s) => {
          const { cost, battery } = figuresOf(s);
          return (
            <button
              key={s.id}
              type="button"
              data-item
              data-near={s === nearest || undefined}
              onClick={() => onPick(s)}
            >
              <span className="shelf-photo">
                <Photo design={s} company={company} view="back" width={240} height={300} />
                <Face id={s.aim} round />
                <span className="visually-hidden">For {buyerBy(s.aim).name}</span>
              </span>
              <span className="shelf-name">
                <b>{s.name}</b>
                <span className="figure">{s.year}</span>
              </span>
              <small>{s.tagline}</small>
              <span className="shelf-figures figure">
                <span>
                  {dollars(cost.total)}
                  <small> to make</small>
                </span>
                <span>{measure(battery.hours, 0.1, 'h')}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="shelf-foot">
        Your phone keeps its name and takes everything else. Undo brings the old one back.
      </p>
    </Dialog>
  );
}
