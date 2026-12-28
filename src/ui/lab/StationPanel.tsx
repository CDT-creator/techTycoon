import { ArrowRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { sound } from '../../audio';
import { type StationId, stationBy, stationOf, stations } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import { figuresOf } from '../design/figures';
import type { EditPhone } from '../design/panel';
import { Advice, serious } from '../design/pictures/parts';
import { Icon } from '../kit';
import { focusIfLost, groupKeys } from '../kit/shared';
import { AimLine } from './AimLine';
import { setDepth, setPage, useLeft } from './depths';
import { LastTime } from './LastTime';
import { objects } from './objects';
import { Presets } from './Presets';
import { ScoreSums } from './ScoreSums';
import type { Depth } from './station';
import type { PlaceId } from './StationRail';
import { focusOf, pageOf, pagesOf } from './stations';

const DEPTHS: { id: Depth; label: string }[] = [
  { id: 'simple', label: 'Simple' },
  { id: 'detailed', label: 'Full' },
  { id: 'expert', label: 'Expert' },
];

interface StationPanelProps {
  id: StationId;
  design: PhoneDesign;
  edit: EditPhone;
  look(focus: Focus): void;
  goTo(place: PlaceId): void;
}

/** The controls of one bench: its name, how deep to go, its pages and the way to the next bench. */
export function StationPanel({ id, design, edit, look, goTo }: StationPanelProps) {
  const { name } = stationBy(id);
  const pages = pagesOf(id, design);
  const depth = useLeft((s) => s.depth[id] ?? 'detailed');
  const page = useLeft((left) => pageOf(id, design, left));
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // A page opens at its top, wherever the last one was scrolled to.
  useLayoutEffect(() => {
    body.current!.scrollTop = 0;
  }, [page.id, depth]);
  // The button that led here has gone with the last bench.
  useEffect(() => focusIfLost(heading.current!), []);

  const troubles = figuresOf(design).problems.filter(
    (p) => serious(p) && stationOf(p.group, p.title) === id,
  );
  const after = stations[stations.findIndex((s) => s.id === id) + 1];
  const { Page } = page;
  return (
    <section id="lab-panel" className="lab-side" role="tabpanel" aria-label={name}>
      <header className="lab-side-top">
        <h2 ref={heading}>{name}</h2>
        <div
          className="lab-depth"
          role="radiogroup"
          aria-label="How much to show"
          onKeyDown={(e) => groupKeys(e)}
        >
          {DEPTHS.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              data-item
              aria-checked={d.id === depth}
              tabIndex={d.id === depth ? 0 : -1}
              onClick={() => {
                sound('tick');
                setDepth(id, d.id);
                // Expert shows the pages of Full, so there the player's own view may stay.
                if ((d.id === 'simple') !== (depth === 'simple')) look(focusOf(id, design));
              }}
            >
              {d.label}
            </button>
          ))}
        </div>
        <AimLine station={id} design={design} />
      </header>
      {depth !== 'simple' && pages.length > 1 && (
        <div
          className="lab-pages"
          role="tablist"
          aria-label={`Pages of the ${name.toLowerCase()}`}
          onKeyDown={(e) => groupKeys(e)}
        >
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              data-item
              aria-selected={p === page}
              tabIndex={p === page ? 0 : -1}
              onClick={() => {
                sound('tap');
                setPage(id, p.id);
                look(p.focus);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
      <div ref={body} className="lab-side-body">
        {depth !== 'simple' && <LastTime station={id} page={page.id} design={design} />}
        {troubles.length > 0 && <Advice problems={troubles} edit={edit} />}
        {depth === 'simple' ? (
          <Presets id={id} design={design} edit={edit} />
        ) : (
          <Page key={page.id} design={design} edit={edit} look={look} expert={depth === 'expert'} />
        )}
        {depth === 'expert' && <ScoreSums station={id} design={design} />}
        <button type="button" className="lab-next" onClick={() => goTo(after?.id ?? 'sheet')}>
          <img src={objects[after?.id ?? 'sheet']} alt="" />
          <span>
            <small>Next</small>
            {after?.name ?? 'Sign off the design'}
          </span>
          <Icon of={ArrowRight} size={18} />
        </button>
      </div>
    </section>
  );
}
