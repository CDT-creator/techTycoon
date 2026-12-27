import { Dices } from 'lucide-react';
import type { ReactNode } from 'react';
import { sound } from '../../../audio';
import { Button } from '../../kit';

interface IdeaProps {
  /** Said of the dice: "Another name". */
  label: string;
  onIdea(): void;
  /** The field that the idea goes into. */
  children: ReactNode;
}

/** A field to write in, with dice beside it for when nothing comes to mind. */
export function Idea({ label, onIdea, children }: IdeaProps) {
  return (
    <div className="idea">
      {children}
      <Button
        icon={Dices}
        aria-label={label}
        title={label}
        onClick={() => {
          sound('tick');
          onIdea();
        }}
      />
    </div>
  );
}
