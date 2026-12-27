import { X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { IconButton } from './IconButton';

export interface ToastMessage {
  text: string;
  /** One thing the player can still do about it, such as Undo. */
  action?: { label: string; run(): void };
}

let current: (ToastMessage & { id: number }) | null = null;
let count = 0;
const watchers = new Set<() => void>();
const show = (next: typeof current) => {
  current = next;
  watchers.forEach((fn) => fn());
};

/**
 * Show a short message. A new one takes the place of the last. Returns what takes
 * it back, for when it is no longer true.
 */
export function toast(message: ToastMessage): () => void {
  const id = ++count;
  show({ ...message, id });
  return () => close(id);
}
const close = (id: number) => current?.id === id && show(null);

/** A message belongs to the screen it was said on, and so does its button. */
export const clearToast = () => current && show(null);

/** Put this once, near the top of the app. */
export function ToastHost() {
  const message = useSyncExternalStore(
    (fn) => {
      watchers.add(fn);
      return () => watchers.delete(fn);
    },
    () => current,
  );
  return (
    <div className="k-toasts" role="status">
      {message && <Toast key={message.id} {...message} />}
    </div>
  );
}

function Toast({ id, text, action }: ToastMessage & { id: number }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return undefined;
    // Longer when there is something to press.
    const timer = setTimeout(() => close(id), action ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [paused, id, action]);
  return (
    <div
      className="k-toast"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div>
        <span>{text}</span>
        {action && (
          <button
            type="button"
            onClick={() => {
              // First, because the button may have something new to say.
              close(id);
              action.run();
            }}
          >
            {action.label}
          </button>
        )}
      </div>
      <IconButton label="Close this message" icon={X} onClick={() => close(id)} />
    </div>
  );
}
