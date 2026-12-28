import { ArrowRight, PenLine } from 'lucide-react';
import { sound } from '../../../audio';
import { claimCards, freedomOf } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { Icon } from '../../kit';
import '../card.css';

/** For the box and the plan: what stands on the box now, and the way to the desk where it is written. */
export function ClaimsCard({ design }: { design: PhoneDesign }) {
  const business = useGame((s) => s.business);
  const lines = claimCards(design, business);
  const open = freedomOf(design, business) !== 'none';
  const unproved = lines.filter((l) => l.proof !== 'proved').length;
  const says = !lines.length
    ? 'It can promise up to three things, with a number for each.'
    : lines.map((l) => l.line).join('. ');
  return (
    <button
      type="button"
      className="claims-card"
      disabled={!open && !lines.length}
      onClick={() => {
        sound('open');
        useGame.getState().go({ name: 'claims', id: design.id });
      }}
    >
      <i>
        <Icon of={PenLine} size={20} />
      </i>
      <span>
        <b>What the box claims</b>
        <small>{says}</small>
      </span>
      {unproved > 0 && (
        <em>{unproved === lines.length ? 'not seen yet' : `${unproved} not seen yet`}</em>
      )}
      <Icon of={ArrowRight} size={18} />
    </button>
  );
}
