import { Plus, TriangleAlert } from 'lucide-react';
import { type SlotInfo, useGame } from '../../state/store';
import { Mark } from '../home/LogoPicker';
import { cx, Icon, onColour } from '../kit';
import { phones, summary } from './words';

interface SlotListProps {
  chosen: number;
  onChoose(slot: number): void;
}

/** The five slots as cards. Choosing one only shows it; nothing is opened yet. */
export function SlotList({ chosen, onChoose }: SlotListProps) {
  const slots = useGame((s) => s.slots);
  const open = useGame((s) => s.slot);
  return (
    <ul className="saves-list" aria-label="Your five slots">
      {slots.map((s) => (
        <li key={s.slot}>
          <button
            type="button"
            className="saves-card"
            aria-pressed={s.slot === chosen}
            onClick={() => onChoose(s.slot)}
          >
            <Badge slot={s} />
            <span className="saves-card-words">
              <b>{s.company?.name ?? (s.damaged ? 'Cannot be read' : 'Empty')}</b>
              {s.twoVersions ? (
                <span className="saves-warn">Two versions</span>
              ) : s.slot === open ? (
                <span className="saves-now">{phones(s.phones)}, playing now</span>
              ) : (
                <span>{s.company ? summary(s) : `Slot ${s.slot}`}</span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The company's logo on its own colour. */
export function Badge({ slot, large }: { slot: SlotInfo; large?: boolean }) {
  const { company, damaged } = slot;
  const size = large ? 34 : 26;
  if (!company)
    return (
      <span className={cx('saves-badge', 'saves-badge-none', large && 'saves-badge-large')}>
        <Icon of={damaged ? TriangleAlert : Plus} size={20} />
      </span>
    );
  return (
    <span
      className={cx('saves-badge', large && 'saves-badge-large')}
      style={{ background: company.colour, color: onColour(company.colour) }}
    >
      <Mark logo={company.logo} name={company.name} size={size} />
    </span>
  );
}
