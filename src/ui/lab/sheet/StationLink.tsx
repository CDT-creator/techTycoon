import { ChevronRight } from 'lucide-react';
import { type StationId, stationBy } from '../../../design/stations';
import { Icon } from '../../kit';
import type { SheetProps } from './sections';

/** The way to the bench where something is decided. */
export function StationLink({ to, goTo }: { to: StationId; goTo: SheetProps['goTo'] }) {
  return (
    <button type="button" className="flight-link" onClick={() => goTo(to)}>
      {stationBy(to).name}
      <Icon of={ChevronRight} size={15} />
    </button>
  );
}
