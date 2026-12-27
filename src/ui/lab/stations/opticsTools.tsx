import { type LucideIcon, Moon, Sun } from 'lucide-react';
import { sound } from '../../../audio';
import { Icon } from '../../kit';
import { useOptics } from './opticsRules';

interface ToolProps {
  /** What it does, in full. */
  label: string;
  /** The same in one short word under the icon. */
  word: string;
  icon: LucideIcon;
  pressed?: boolean;
  /** Without it the tool is switched off. */
  onClick?(): void;
}

export function Tool({ label, word, icon, pressed, onClick }: ToolProps) {
  return (
    <button
      type="button"
      className="optics-tool"
      aria-label={label}
      aria-pressed={pressed}
      disabled={!onClick}
      onClick={onClick}
    >
      <Icon of={icon} size={18} />
      <span aria-hidden>{word}</span>
    </button>
  );
}

/** The light that every picture on this bench is taken in. */
export function TimeOfDay() {
  const { night } = useOptics();
  return (
    <Tool
      label={night ? 'Night. Show pictures by day' : 'Day. Show pictures by night'}
      word={night ? 'Night' : 'Day'}
      icon={night ? Moon : Sun}
      pressed={night}
      onClick={() => {
        sound('tap');
        useOptics.setState({ night: !night });
      }}
    />
  );
}
