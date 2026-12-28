import { FileText, Package, PackageOpen, Pencil, Scale } from 'lucide-react';
import type { ReactNode, Ref } from 'react';
import type { PhoneDesign } from '../../design/types';
import { HoldButton } from '../hands';
import { Icon } from '../kit';
import { Face } from '../lab/sheet/Face';
import { SignedPaper } from '../lab/sheet/Paper';
import { called, fitFor, fitWords, MOST_FIT } from '../lab/sheet/people';
import { Tastes } from '../lab/sheet/Tastes';
import { whenWas } from './dates';

export interface SummaryActions {
  edit(): void;
  box(): void;
  unbox(): void;
  compare(): void;
}

interface ActionsProps {
  actions: SummaryActions;
  /** The one that is the next thing to do, if it is one of these. */
  main: 'edit' | 'box' | null;
  /** It can still be drawn differently. */
  free: boolean;
  id: string;
}

/** What can be done with this phone. Always in view. */
export function Actions({ actions, main, free, id }: ActionsProps) {
  const action = (label: string, icon: ReactNode, run: () => void, on = false) => (
    <button type="button" data-main={on || undefined} onClick={run}>
      {icon}
      {label}
    </button>
  );
  return (
    <div className="device-actions">
      {free
        ? action('Edit', <Icon of={Pencil} size={22} />, actions.edit, main === 'edit')
        : action('Sheet', <Icon of={FileText} size={22} />, actions.edit)}
      {action('Box', <Icon of={Package} size={22} />, actions.box, main === 'box')}
      {action('Unbox', <Icon of={PackageOpen} size={22} />, actions.unbox)}
      <HoldButton id={id} />
      {action('Compare', <Icon of={Scale} size={22} />, actions.compare)}
    </div>
  );
}

interface SummaryProps {
  ref?: Ref<HTMLDivElement>;
  design: PhoneDesign;
}

/** How it suits the people it is for, and the signature once it has one. */
export function Summary({ ref, design }: SummaryProps) {
  const { value, tastes } = fitFor(design, design.aim);
  const { signedAt } = design;
  return (
    <div ref={ref} className="device-summary">
      <div className="device-fit">
        <Face id={design.aim} round />
        <div>
          <p className="device-word">
            <b className="figure">{value.toFixed(1)}</b> fit out of {MOST_FIT}
          </p>
          <p className="device-line">
            For {called(design.aim)}. {fitWords(value)}.
          </p>
        </div>
      </div>
      {tastes.length > 0 && <Tastes tastes={tastes} />}
      {signedAt && (
        <figure className="device-signed">
          <SignedPaper design={design} />
          <figcaption>Signed off {lower(whenWas(signedAt, Date.now()))}</figcaption>
        </figure>
      )}
    </div>
  );
}

/** "Today at 14:02" in the middle of a sentence. Days and months keep their capital. */
const lower = (text: string) => text.replace(/^(Today|Yesterday)/, (word) => word.toLowerCase());
