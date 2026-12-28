import { ArrowRight, Hand } from 'lucide-react';
import { sound } from '../../audio';
import { bugsIn, EACH_ROUND, type Job, trialsLeft, trialsOf } from '../../business';
import { useGame } from '../../state/store';
import { Icon } from '../kit';
import './card.css';

const COUNT = ['No tests', 'One test', 'Two tests', 'Three tests', 'Four tests'];

/** For the test lab: the way to the tests of one's own, how many are left, and what they found. */
export function TryItCard({ job }: { job: Job }) {
  const { project, design } = job;
  const left = trialsLeft(project);
  const { finds, found } = trialsOf(project);
  const names = finds ? bugsIn(found.slice(-finds), design).map((b) => `“${b.name}”`) : [];
  const says = names.length
    ? `You found ${names.join(' and ')}. It will be mended.`
    : left === EACH_ROUND
      ? 'Hold it, play on it, or let it fall. You may find what the lab has not.'
      : left
        ? 'Nothing found so far. That is good news as well.'
        : 'You looked in four places. The phone still works, and so do you.';
  return (
    <button
      type="button"
      className="tryit"
      onClick={() => {
        sound('open');
        useGame.getState().go({ name: 'hands', id: design.id });
      }}
    >
      <i>
        <Icon of={Hand} size={22} />
      </i>
      <span>
        <b>While the lab works: try it yourself</b>
        <small>{says}</small>
      </span>
      <em className="figure">{COUNT[left]} left</em>
      <Icon of={ArrowRight} size={18} />
    </button>
  );
}
