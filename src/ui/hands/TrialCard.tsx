import { Check } from 'lucide-react';
import type { Suspicion, TrialId } from '../../business';
import { Icon } from '../kit';
import { objects } from '../lab/objects';
import { TRIAL_WORDS, WORRY } from './words';

/** What a test says that found no bug. */
export const NOTHING = 'Nothing here';

interface TrialCardProps {
  id: TrialId;
  /** How much could go wrong on this side, or null where nobody looks for bugs any more. */
  worry: Suspicion['worry'] | null;
  chosen: boolean;
  /** What came of it in this round, or null when it has not been done. */
  result: string | null;
  /** It cannot be done now. */
  shut: boolean;
  onPick(): void;
}

/** One test of one's own: what it looks at, and once it is done, what it found. */
export function TrialCard({ id, worry, chosen, result, shut, onPick }: TrialCardProps) {
  const { name, looks, picture } = TRIAL_WORDS[id];
  const found = result !== null && result !== NOTHING;
  return (
    <button
      type="button"
      className="trial"
      aria-pressed={chosen}
      disabled={shut}
      data-done={result !== null || undefined}
      onClick={onPick}
    >
      <img src={found ? objects.bug : objects[picture]} alt="" />
      <span>
        <b>{name}</b>
        <small>{result ?? looks}</small>
      </span>
      {result !== null ? (
        <Icon of={Check} size={16} />
      ) : (
        worry && (
          <em aria-label={WORRY[worry]}>
            {[1, 2, 3].map((n) => (
              <i key={n} data-on={n <= worry || undefined} />
            ))}
          </em>
        )
      )}
    </button>
  );
}
