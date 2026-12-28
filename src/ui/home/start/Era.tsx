import { memo } from 'react';
import { shortDate } from '../../../business';
import type { Day } from '../../../design/days';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../../design/figures';
import { useUnits } from '../../design/units';
import { measure, money } from '../../kit';
import { type ObjectId, objects } from '../../lab/objects';
import { dateOf } from '../news/when';
import { eraOf } from '../years';

/** The year in large figures, and what phones were like. */
export const Era = memo(function Era({ year, day }: { year: number; day?: Day }) {
  const { title, text } = eraOf({ year, day });
  return (
    <div className="start-era" aria-live="polite">
      <strong className="figure">{year}</strong>
      {day && <small className="figure">The shops of {shortDate(dateOf({ year, on: day }))}</small>}
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
});

/** What has been chosen, before it goes into the lab. */
export function Chosen({
  design,
  name,
  from,
}: {
  design: PhoneDesign;
  name: string;
  from: string;
}) {
  const { weight, thick } = useUnits();
  const { cost, battery, weight: grams } = figuresOf(design);
  const figures: [picture: ObjectId, value: string, label: string][] = [
    ['cost', money(cost.total), 'to make one'],
    ['hours', measure(battery.hours, 0.1, 'hours'), 'of mixed use'],
    ['weight', weight(grams), 'in the hand'],
    ['thickness', thick(design.body.thickness), 'thick'],
  ];
  return (
    <div className="start-era">
      <h2>{name}</h2>
      <p>{from}</p>
      <dl>
        {figures.map(([picture, value, label]) => (
          <div key={picture}>
            <img src={objects[picture]} alt="" />
            <dd className="figure">{value}</dd>
            <dt>{label}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}
