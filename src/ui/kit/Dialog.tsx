import { overlay } from '../../app/overlay';
import { X } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from './IconButton';

export interface DialogProps {
  open: boolean;
  title: string;
  /** Escape, the close button or a tap outside. */
  onClose(): void;
  children?: ReactNode;
  /** Buttons along the bottom. Put the main one last. */
  actions?: ReactNode;
}

export function Dialog(p: DialogProps) {
  return p.open ? createPortal(<Panel {...p} />, overlay()) : null;
}

const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled), select, textarea, [tabindex="0"]';

function Panel({ title, onClose, children, actions }: DialogProps) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = panel.current!.parentElement!;
    const before = document.activeElement as HTMLElement | null;
    // Everything behind is switched off, for fingers and screen readers alike.
    const behind = [...overlay().children].filter((el) => el !== root && !el.hasAttribute('inert'));
    behind.forEach((el) => el.setAttribute('inert', ''));
    panel.current!.focus();
    return () => {
      behind.forEach((el) => el.removeAttribute('inert'));
      before?.focus();
    };
  }, []);

  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    }
    if (e.key !== 'Tab') return;
    const stops = [...panel.current!.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = stops[0];
    const last = stops.at(-1);
    const at = document.activeElement;
    if (e.shiftKey ? at === first || at === panel.current : at === last) {
      e.preventDefault();
      (e.shiftKey ? last : first)?.focus();
    }
  };
  return (
    <div
      className="k-dialog-back"
      onKeyDown={keys}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        className="k-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
      >
        <header>
          <h2 id={id}>{title}</h2>
          <IconButton label="Close" icon={X} onClick={onClose} />
        </header>
        {children && <div className="k-dialog-body">{children}</div>}
        {actions && <footer>{actions}</footer>}
      </div>
    </div>
  );
}
