import {
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { SheetMover } from './sheetMover';
import { useStable } from './shared';
import type { SheetStop } from './snap';

export interface SheetProps {
  label: string;
  /** Always in view and always draggable: a title or a CategoryRail. */
  header?: ReactNode;
  children: ReactNode;
  /** Where it rests. Changing this moves it there. */
  stop?: SheetStop;
  /** The player moved it. */
  onStop?(stop: SheetStop): void;
  /** Visible pixels at `peek`. Normally the handle and header. */
  peek?: number;
  /** Share of the screen at `half`. */
  half?: number;
  /** Pixels left clear above it at `full`. */
  gap?: number;
  /**
   * The lowest stop at which the contents scroll. Below it, a swipe on them moves
   * the sheet. Use `half` when the 3D view has to stay in sight while browsing:
   * the handle and header then make the sheet taller.
   */
  scrollFrom?: 'half' | 'full';
  /**
   * Visible height in pixels, on every frame while it moves. Pass it straight to
   * `studio.setPadding`, not to React state.
   */
  onHeight?(height: number): void;
}

/**
 * A panel along the bottom that follows the finger and settles at one of three
 * heights. It never dims or blocks what is behind it. The nearest positioned
 * parent decides how much room it has.
 */
export function Sheet(p: SheetProps) {
  const { stop: wanted = 'half', peek, half = 0.5, gap = 72, scrollFrom = 'full' } = p;
  const panel = useRef<HTMLElement>(null);
  const [stop, setStop] = useState(wanted);
  const onHeight = useStable((h: number) => p.onHeight?.(h));
  const onStop = useStable((next: SheetStop) => {
    setStop(next);
    p.onStop?.(next);
  });
  const [mover] = useState(() => new SheetMover(wanted, { onHeight, onStop }));

  useLayoutEffect(() => mover.attach(panel.current!), [mover]);
  useLayoutEffect(
    () => mover.setSizes({ peek, half, gap, scrollFrom }),
    [mover, peek, half, gap, scrollFrom],
  );
  useEffect(() => {
    setStop(wanted);
    mover.go(wanted);
  }, [mover, wanted]);

  const next = (direction: 1 | -1) => mover.step(direction);
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    next(e.key === 'ArrowUp' ? 1 : -1);
  };
  /** Tabbing into a lowered sheet raises it. */
  const reveal = (e: FocusEvent) => {
    if (stop === 'peek' && e.target.matches(':focus-visible')) mover.step(1);
  };
  return (
    <section ref={panel} className="k-sheet" aria-label={p.label} data-stop={stop}>
      <div
        className="k-sheet-head"
        onPointerDown={(e) => mover.press(e)}
        onPointerMove={(e) => mover.pull(e)}
        onPointerUp={(e) => mover.release(e.timeStamp)}
        onPointerCancel={(e) => mover.release(e.timeStamp)}
      >
        <button
          type="button"
          className="k-sheet-handle"
          aria-label={stop === 'full' ? 'Lower the panel' : 'Raise the panel'}
          onClick={() => next(stop === 'full' ? -1 : 1)}
          onKeyDown={keys}
        >
          <i />
        </button>
        {p.header}
      </div>
      <div className="k-sheet-body" onFocusCapture={reveal}>
        {p.children}
      </div>
    </section>
  );
}
