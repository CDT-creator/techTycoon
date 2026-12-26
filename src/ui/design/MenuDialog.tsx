import { Copy, Dices, type LucideIcon, Shapes, Trash2 } from 'lucide-react';
import { Dialog, Icon } from '../kit';

export interface MenuActions {
  surprise(): void;
  starters(): void;
  duplicate(): void;
  scrap(): void;
}
interface MenuDialogProps extends MenuActions {
  name: string;
  onClose(): void;
}

export function MenuDialog({ name, onClose, ...actions }: MenuDialogProps) {
  const rows: [LucideIcon, string, string, () => void][] = [
    [Dices, 'Surprise me', 'A new phone that works, from parts of its year.', actions.surprise],
    [Shapes, 'Start from a ready-made phone', 'Pick one and make it yours.', actions.starters],
    [Copy, 'Make a copy', 'Try something without losing this one.', actions.duplicate],
    [Trash2, 'Scrap it', 'You can bring it back straight away.', actions.scrap],
  ];
  return (
    <Dialog open title={name} onClose={onClose}>
      <div className="design-menu">
        {rows.map(([icon, label, hint, run]) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              onClose();
              run();
            }}
          >
            <Icon of={icon} size={22} />
            <span>
              {label}
              <small>{hint}</small>
            </span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}
