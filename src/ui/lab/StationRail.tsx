import { memo } from 'react';
import type { Figures } from '../../design/engineering';
import { type StationId, stationOf, stations } from '../../design/stations';
import { groupKeys } from '../kit/shared';
import { objects } from './objects';
import { Seal } from './sheet/Seal';

export type PlaceId = StationId | 'sheet';

interface StationRailProps {
  figures: Figures;
  open: PlaceId;
  signed: boolean;
  /** Benches about which the last phone has taught something. */
  taught: readonly StationId[];
  onOpen(id: PlaceId): void;
}

/** The walk through the lab: nine benches, then the desk where the sheet is signed. */
export const StationRail = memo(function StationRail(props: StationRailProps) {
  const { figures, open, signed, taught, onOpen } = props;
  const serious = figures.problems.filter((p) => p.level !== 'tip');
  const at = (id: StationId) => serious.filter((p) => stationOf(p.group, p.title) === id);
  const items = [
    ...stations.map((s) => ({ id: s.id as PlaceId, label: s.short, troubles: at(s.id) })),
    { id: 'sheet' as const, label: 'Sign off', troubles: [] },
  ];
  return (
    <nav className="lab-rail" aria-label="Places in the lab">
      <div role="tablist" aria-orientation="vertical" onKeyDown={(e) => groupKeys(e)}>
        {items.map(({ id, label, troubles }) => (
          <button
            key={id}
            type="button"
            role="tab"
            data-item
            data-place={id}
            aria-selected={id === open}
            aria-controls="lab-panel"
            tabIndex={id === open ? 0 : -1}
            onClick={() => onOpen(id)}
          >
            <img src={objects[id]} alt="" />
            <span>{label}</span>
            {id === 'sheet' && signed && (
              <>
                <Seal />
                <span className="visually-hidden">, signed</span>
              </>
            )}
            {troubles.length > 0 && (
              <i data-level={troubles.some((p) => p.level === 'stop') ? 'stop' : 'warn'}>
                <span className="visually-hidden">
                  {troubles.length} {troubles.length > 1 ? 'problems' : 'problem'}
                </span>
              </i>
            )}
            {!troubles.length && taught.some((bench) => bench === id) && (
              <i data-level="note">
                <span className="visually-hidden">, a lesson from the last phone</span>
              </i>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
});
