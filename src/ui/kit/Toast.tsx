import { X } from 'lucide-react';
import {
  type CSSProperties,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { overlay } from '../../app/overlay';
import { boxOf, useAppSize } from '../../app/turn';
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

/**
 * Messages stand to the left of whatever is marked with `data-clear`: the panel of a
 * screen, its tools or its main button. Returns how much of the right that takes.
 */
function takenOnTheRight(width: number): number {
  const marked = [...overlay().querySelectorAll('[data-clear]')];
  const left = Math.min(width, ...marked.map((el) => boxOf(el).left));
  // On an upright tablet the panel lies along the bottom, and has nothing beside it.
  return left > width * 0.4 ? width - left : 0;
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
  const { width } = useAppSize();
  const [taken, setTaken] = useState(0);
  useLayoutEffect(() => setTaken(takenOnTheRight(width)), [message, width]);
  return (
    <div className="k-toasts" role="status" style={{ '--taken': `${taken}px` } as CSSProperties}>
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
  const card = useRef<HTMLDivElement>(null);
  // An open dialog gives up as much of its room as the message takes.
  useLayoutEffect(() => {
    const { style } = overlay();
    const watch = new ResizeObserver(() =>
      style.setProperty('--toast-room', `${card.current?.offsetHeight ?? 0}px`),
    );
    watch.observe(card.current!);
    return () => {
      watch.disconnect();
      style.removeProperty('--toast-room');
    };
  }, []);
  return (
    <div
      ref={card}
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
