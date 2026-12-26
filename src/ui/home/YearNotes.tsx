import { memo, useMemo } from 'react';
import type { PhoneDesign } from '../../design/types';
import type { Focus } from '../../three/phone/model';
import type { View } from '../../three/studio';
import { SectionHeading } from '../kit';
import { FIRST_YEAR } from './blank';
import { Photo } from './Photo';
import { type Arrival, arrivals, eras, insideNews } from './years';

/** What phones were like in a year, and what could be put in one for the first time. */
export const YearNotes = memo(function YearNotes({ year }: { year: number }) {
  const seen = useMemo(() => arrivals(year), [year]);
  const inside = useMemo(() => insideNews(year), [year]);
  const { title, text } = eras[year]!;
  return (
    <div className="home-year">
      <div className="home-era" aria-live="polite">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <SectionHeading
        small
        title={year === FIRST_YEAR ? 'On sale from the start' : `Just arrived in ${year}`}
      />
      <ul className="home-news k-scroller">
        {seen.map((a) => (
          <li key={`${year} ${a.id}`}>
            <Photo design={a.design} company={null} view={viewOf(a)} width={300} height={224} />
            <small>{a.kind}</small>
            <b>{a.name}</b>
            <span>{a.blurb}</span>
          </li>
        ))}
      </ul>
      <dl className="home-inside">
        {inside.map((line) => (
          <div key={line.label}>
            <dt>{line.label}</dt>
            <dd>{line.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
});

const SHAPE = 300 / 224;
const close = (d: PhoneDesign, view: Partial<View>): View => ({
  yaw: 0,
  pitch: 0.1,
  distance: 13,
  x: 0,
  y: 0,
  aspect: SHAPE,
  ...view,
  ...(view.y === undefined ? { y: d.body.height / 20 - 2.2 } : {}),
});

/** Where to stand to see what is new about a phone. */
function viewOf({ part, design }: Arrival): Focus | View {
  if (part === 'material') return close(design, { yaw: Math.PI - 0.5, pitch: 0.25, y: -1 });
  if (part === 'top') return close(design, { yaw: -0.3, distance: 12 });
  if (part === 'front')
    return close(design, { yaw: -0.3, distance: 15, y: 2.4 - design.body.height / 20 });
  return part;
}
