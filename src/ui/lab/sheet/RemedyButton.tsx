import type { Problem } from '../../../design/engineering';
import type { EditPhone } from '../../design/panel';
import { inline } from '../../design/words';
import { TryButton } from './TryButton';

interface RemedyButtonProps {
  problem: Problem;
  /** Of the phone, for the diary. */
  name: string;
  edit: EditPhone;
}

/** What the engineers would do about a problem, when they know something. */
export const RemedyButton = ({ problem: { title, fix }, name, edit }: RemedyButtonProps) =>
  fix && (
    <TryButton
      label={fix.label}
      run={() => edit(fix.apply, `fix:${title}`, `Fixed ${name}: ${inline(fix.label)}`)}
    />
  );
