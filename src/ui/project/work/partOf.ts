import type { StationId } from '../../../design/stations';
import type { Focus } from '../../../three/phone/model';
import { stationViews } from '../../lab/stations';

/** The view of a page of the lab, for whatever belongs to it. The battery alone says more than the whole inside. */
export const partOf = ({ bench, page }: { bench: StationId; page?: string }): Focus =>
  page === 'battery'
    ? 'battery'
    : (stationViews[bench].pages.find((p) => p.id === page)?.focus ?? 'whole');
