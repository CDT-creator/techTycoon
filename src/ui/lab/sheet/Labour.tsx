import { useMemo } from 'react';
import { measure } from '../../kit';
import { featureWork } from './featureWork';
import type { SheetProps } from './sections';
import { StationLink } from './StationLink';

/** Phones in every hundred. */
const hundredth = (share: number) => measure(share * 100, 0.1);

/** The days and the faults that all the features come to, which no single switch can show. */
export function Labour({ design, goTo }: Pick<SheetProps, 'design' | 'goTo'>) {
  const { days, faults, most, usual } = useMemo(() => featureWork(design), [design]);
  return (
    <div className="flight-says">
      <header>
        <h3>What its features take</h3>
        <StationLink to="features" goTo={goTo} />
      </header>
      <p className="flight-heads flight-labour">
        <span>
          <b className="figure">+{days}</b>
          <small>days of development, {usual.days} for an ordinary phone</small>
        </span>
        <span>
          <b className="figure">+{hundredth(faults)}</b>
          <small>in 100 come back broken, {hundredth(usual.faults)} for an ordinary phone</small>
        </span>
      </p>
      {most.length > 0 && (
        <p>
          {most.length > 1 ? 'Most of the days go to' : 'All of the days go to'}{' '}
          {most.map((f) => `${f.name}, ${f.days}`).join(', and ')}.
        </p>
      )}
    </div>
  );
}
