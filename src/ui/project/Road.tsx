import { Check } from 'lucide-react';
import { dateOn, type Job, type Milestone, moved, shortDate, type StopId } from '../../business';
import { Icon } from '../kit';
import { type ObjectId, objects } from '../lab/objects';
import { daysText } from './costs';

const PLACES: { id: Extract<Milestone, StopId | 'launch'>; name: string; picture: ObjectId }[] = [
  { id: 'prototype', name: 'Prototype', picture: 'prototype' },
  { id: 'lab', name: 'Test lab', picture: 'testlab' },
  { id: 'sample', name: 'Factory', picture: 'factory' },
  { id: 'price', name: 'Price', picture: 'shop' },
  { id: 'plan', name: 'Order', picture: 'stock' },
  { id: 'launch', name: 'Launch', picture: 'star' },
];

interface RoadProps {
  job: Job;
  stop: StopId;
  /** Days the answer that is shown moves everything after this stop. */
  days: number;
}

/** The way from the first prototype to the shops, with the date of every stop. A tried answer moves them. */
export function Road({ job: { business, project }, stop, days }: RoadProps) {
  const stops = moved(project.stops, business.day, days);
  const here = PLACES.findIndex((p) => p.id === stop);
  return (
    <ol className="stop-road" aria-label="The way to the shops">
      {PLACES.map(({ id, name, picture }, i) => {
        const shift = stops[id] - project.stops[id];
        const state = i < here ? 'done' : i === here ? 'now' : 'ahead';
        return (
          <li key={id} data-state={state} aria-current={state === 'now' ? 'step' : undefined}>
            <span>
              <img src={objects[picture]} alt="" />
              {state === 'done' && <Icon of={Check} size={12} />}
            </span>
            <div>
              <b>{name}</b>
              <small data-moved={shift > 0 ? 'later' : shift < 0 ? 'sooner' : undefined}>
                {shortDate(dateOn(business.opened, stops[id]))}
              </small>
            </div>
            {id === 'launch' && shift !== 0 && (
              <em className="figure" key={shift} data-tone={shift > 0 ? 'bad' : 'good'}>
                {daysText(shift)}
              </em>
            )}
          </li>
        );
      })}
    </ol>
  );
}
