import { X } from 'lucide-react';
import { type CSSProperties, useEffect, useMemo, useRef } from 'react';
import { useBack } from '../../app/back';
import type { PhoneDesign } from '../../design/types';
import type { EditPhone } from '../design/panel';
import { useUnits } from '../design/units';
import { IconButton } from '../kit';
import { useStable } from '../kit/shared';
import { objects } from './objects';
import type { ReadoutId } from './Readouts';
import { HelpLine } from './sheet/HelpLine';
import { helpsFor } from './sheet/helps';
import { PackedPhone } from './sheet/PackedPhone';
import type { SheetProps } from './sheet/sections';
import { StationLink } from './sheet/StationLink';
import { storyOf } from './sheet/stories';
import './sheet/tale.css';

interface BreakdownProps {
  id: ReadoutId;
  design: PhoneDesign;
  edit: EditPhone;
  goTo: SheetProps['goTo'];
  onClose(): void;
}

/**
 * Where a figure comes from, and the one or two changes that would do most for it. It
 * takes the place of the controls, so the phone and its figures can be seen to change.
 */
export function Breakdown({ id, design, edit, goTo, onClose }: BreakdownProps) {
  const units = useUnits();
  const { figure, about, says, heading, lines } = storyOf(id, design, units);
  const helps = useMemo(() => helpsFor(id, design, units), [id, design, units]);
  const most = Math.max(...lines.map((l) => l.amount), 0.01);
  // Keys and screen readers follow it in, and go back to the figure that was asked about.
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current!.focus({ preventScroll: true }), [id]);
  const close = useStable(() => {
    onClose();
    document.querySelector<HTMLElement>(`[data-figure=${id}]`)?.focus();
  });
  useBack(close);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, [close]);
  return (
    <aside key={id} className="tale" aria-label={`${figure} ${about}`}>
      <header>
        <img src={objects[id]} alt="" />
        <h2 ref={title} tabIndex={-1}>
          <span className="figure">{figure}</span> {about}
        </h2>
        <IconButton label="Close" icon={X} onClick={close} />
      </header>
      <p>{says}</p>
      <div className="tale-body">
        <section>
          {id === 'space' && <PackedPhone design={design} />}
          <h3>{heading}</h3>
          <ul className="tale-lines">
            {lines.map((l) => (
              <li key={l.label} data-kind={l.kind}>
                <span>{l.label}</span>
                <i style={{ '--share': l.amount / most } as CSSProperties} />
                <b className="figure">{l.text}</b>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>What would help most</h3>
          {helps.map((h) => (
            <div key={h.what} className="tale-help">
              <HelpLine help={h} design={design} edit={edit} />
              <StationLink to={h.station} goTo={goTo} />
            </div>
          ))}
          {!helps.length && (
            <p>
              {id === 'speed' && figure === '100%'
                ? 'There is nothing to gain. It cannot hold more than all of it.'
                : `Nothing on sale in ${design.year} does better without spoiling something that matters more.`}
            </p>
          )}
        </section>
      </div>
    </aside>
  );
}
