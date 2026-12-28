import { memo, useMemo, useRef } from 'react';
import type { Day } from '../../../design/days';
import type { PhoneDesign } from '../../../design/types';
import { FIRST_YEAR } from '../../../design/years';
import type { Focus } from '../../../three/phone/model';
import type { View } from '../../../three/studio';
import { useEdges } from '../../kit/shared';
import { Photo } from '../Photo';
import { type Arrival, arrivals, insideNews } from '../years';

/** What could be put in a phone for the first time that year. */
export const News = memo(function News({ year, day }: { year: number; day?: Day }) {
  const row = useRef<HTMLUListElement>(null);
  useEdges(row);
  const seen = useMemo(() => arrivals({ year, day }), [year, day]);
  const inside = useMemo(() => insideNews({ year, day }), [year, day]);
  if (!seen.length && !inside.length) return null;
  return (
    <section className="start-news">
      <h3>{year === FIRST_YEAR ? 'On sale from the start' : `Just arrived in ${year}`}</h3>
      <ul ref={row} className="k-scroller">
        {seen.map((a) => (
          <li key={`${year} ${a.id}`} title={a.blurb}>
            <Photo {...newsShot(a)} />
            <b>{a.name}</b>
            <small>{a.kind}</small>
          </li>
        ))}
      </ul>
      <dl>
        {inside.map((line) => (
          <div key={line.label}>
            <dt>{line.label}</dt>
            <dd>{line.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
});

/** A picture of something new. Nobody's name is on it yet. */
export const newsShot = (a: Arrival) => ({
  design: a.design,
  company: null,
  view: viewOf(a),
  width: 240,
  height: 180,
});

const close = (d: PhoneDesign, view: Partial<View>): View => ({
  yaw: 0,
  pitch: 0.1,
  distance: 13,
  x: 0,
  y: d.body.height / 20 - 2.2,
  aspect: 240 / 180,
  ...view,
});

/** Where to stand to see what is new about a phone. */
function viewOf({ part, design }: Arrival): Focus | View {
  if (part === 'material') return close(design, { yaw: Math.PI - 0.5, pitch: 0.25, y: -1 });
  if (part === 'top') return close(design, { yaw: -0.3, distance: 12 });
  if (part === 'front')
    return close(design, { yaw: -0.3, distance: 15, y: 2.4 - design.body.height / 20 });
  return part;
}
