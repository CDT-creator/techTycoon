import { useEffect, useState, useSyncExternalStore } from 'react';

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

/** Show a short message. A new one takes the place of the last. */
export function toast(message: ToastMessage) {
  show({ ...message, id: ++count });
}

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
    const close = () => current?.id === id && show(null);
    // Longer when there is something to press.
    const timer = setTimeout(close, action ? 8000 : 4000);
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
      <span>{text}</span>
      {action && (
        <button
          type="button"
          onClick={() => {
            action.run();
            show(null);
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
