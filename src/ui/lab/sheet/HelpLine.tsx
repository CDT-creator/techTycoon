import { Wrench } from 'lucide-react';
import { sound } from '../../../audio';
import type { PhoneDesign } from '../../../design/types';
import { useGame } from '../../../state/store';
import { inline } from '../../design/words';
import { Button } from '../../kit';
import type { Help } from './helps';
import './help.css';

/** A change that would help, what it gives and takes, and a button that makes it. */
export function HelpLine({ help, design }: { help: Help; design: PhoneDesign }) {
  const { what, gives, takes, kind, apply } = help;
  const make = () => {
    sound('success');
    const note = `Took advice on ${design.name}: ${inline(what)}`;
    useGame.getState().edit(design.id, apply, `help:${kind}`, note);
  };
  return (
    <div className="help-line">
      <p>
        <strong>{what}</strong> {gives}. <span>{takes}</span>
      </p>
      <Button size="s" icon={Wrench} onClick={make}>
        Do it
      </Button>
    </div>
  );
}
