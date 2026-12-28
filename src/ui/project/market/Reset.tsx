import { RotateCcw } from 'lucide-react';
import { sound } from '../../../audio';
import { IconButton } from '../../kit';

interface ResetProps {
  /** One word for where it goes back to: "Fair", "Likely". */
  word: string;
  /** The same in full, with that word in it. */
  label: string;
  onReset(): void;
}

/** Back to where a dial began. It stands beside the number once that has been moved. */
export function Reset({ word, label, onReset }: ResetProps) {
  return (
    <IconButton
      className="market-reset"
      icon={RotateCcw}
      word={word}
      label={label}
      onClick={() => {
        sound('undo');
        onReset();
      }}
    />
  );
}
