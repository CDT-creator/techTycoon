import { Shuffle } from 'lucide-react';
import { useState } from 'react';
import { sound } from '../../audio';
import { Chip, IconButton, TextField } from '../kit';
import { shuffler } from './names';

interface NameFieldProps {
  label: string;
  value: string;
  /** Used if the field is left empty, and shown in it until then. */
  fallback: string;
  max: number;
  ideas: readonly string[];
  onChange(value: string): void;
  /**
   * The Enter key. There is no form around the field, because the frame the game
   * may run in does not let forms be sent.
   */
  onEnter?(): void;
}

/** A name to type, or three ideas to tap and a button for three more. */
export function NameField(p: NameFieldProps) {
  const { label, value, fallback, max, ideas, onChange, onEnter } = p;
  const [names] = useState(() => shuffler(ideas));
  const [three, setThree] = useState(() => names.next(3, fallback));
  return (
    <div
      className="home-name"
      onKeyDown={(e) => e.key === 'Enter' && e.target instanceof HTMLInputElement && onEnter?.()}
    >
      <TextField
        label={label}
        value={value}
        max={max}
        placeholder={fallback}
        enterKeyHint={onEnter ? 'next' : 'done'}
        onChange={onChange}
      />
      <IconButton
        label="More ideas"
        icon={Shuffle}
        kind="solid"
        onClick={() => {
          sound('tick');
          setThree(names.next(3, value));
        }}
      />
      <div className="home-ideas" role="group" aria-label="Ideas">
        {three.map((name) => (
          <Chip
            key={name}
            onClick={() => {
              sound('pick');
              onChange(name);
            }}
          >
            {name}
          </Chip>
        ))}
      </div>
    </div>
  );
}
