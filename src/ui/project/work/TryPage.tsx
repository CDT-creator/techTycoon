import type { Job } from '../../../business';
import { TryItCard } from '../../hands';
import { type ObjectId, objects } from '../../lab/objects';
import './try.css';

const REASONS: { picture: ObjectId; text: string }[] = [
  { picture: 'prototype', text: 'Switch it on, play on it, take a picture with it.' },
  { picture: 'testlab', text: 'Let it fall, drown it, bend it. There are more.' },
  { picture: 'tick', text: 'What you find is mended before the launch.' },
];

/** The door to the tests of one's own, and why somebody would go through it. Nobody has to. */
export function TryPage({ job }: { job: Job }) {
  return (
    <div className="try-page">
      <TryItCard job={job} />
      <ul>
        {REASONS.map(({ picture, text }) => (
          <li key={text}>
            <img src={objects[picture]} alt="" />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
