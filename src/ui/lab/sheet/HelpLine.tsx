import type { PhoneDesign } from '../../../design/types';
import type { EditPhone } from '../../design/panel';
import { inline } from '../../design/words';
import type { Help } from './helps';
import './help.css';
import { TryButton } from './TryButton';

interface HelpLineProps {
  help: Help;
  design: PhoneDesign;
  edit: EditPhone;
}

/** A change that would help, what it gives and takes, and a button that makes it. */
export function HelpLine({ help, design, edit }: HelpLineProps) {
  const { what, gives, takes, kind, apply } = help;
  return (
    <div className="help-line">
      <p>
        <strong>{what}</strong> {gives}. <span>{takes}</span>
      </p>
      <TryButton
        label="Do it"
        run={() => edit(apply, `help:${kind}`, `Took advice on ${design.name}: ${inline(what)}`)}
      />
    </div>
  );
}
