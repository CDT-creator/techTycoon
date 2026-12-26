import type { LucideIcon } from 'lucide-react';
import {
  isValidElement,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';
import { nextInGroup } from './group';

export const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

/** Every icon in the app is drawn through here, so they share one line weight. */
export function Icon({ of: Glyph, size = 20 }: { of: LucideIcon; size?: number }) {
  return <Glyph size={size} strokeWidth={1.75} absoluteStrokeWidth aria-hidden focusable={false} />;
}

/** A callback that never changes identity but always runs the latest version. */
export function useStable<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}

export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Pictures are usually written inline, so a new element arrives on every render.
 * Compare what they would draw instead of the object.
 */
export function sameNode(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  return (
    isValidElement<object>(a) &&
    isValidElement<object>(b) &&
    a.type === b.type &&
    a.key === b.key &&
    sameProps(a.props, b.props)
  );
}
export function sameProps(a: object, b: object): boolean {
  const before = Object.entries(a);
  return (
    before.length === Object.keys(b).length &&
    before.every(([k, v]) => k in b && sameNode(v, b[k as keyof typeof b]))
  );
}

/**
 * Arrow keys for a group of `[data-item]` buttons. Focus moves to the next one
 * and presses it, unless it cannot be chosen.
 */
export function groupKeys(e: KeyboardEvent<HTMLElement>, press = true) {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-item]')];
  const from = items.indexOf(document.activeElement as HTMLElement);
  if (from < 0) return;
  const to = nextInGroup(
    items.map((i) => i.getBoundingClientRect()),
    from,
    e.key,
  );
  if (to === null) return;
  e.preventDefault();
  const next = items[to]!;
  next.focus();
  if (press && next.getAttribute('aria-disabled') !== 'true') next.click();
}

/** Marks a sideways scroller with `data-more` so its cut-off edges can fade. */
export function useEdges(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const check = () => {
      const start = el.scrollLeft > 2;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      el.dataset.more = `${start ? 'start' : ''} ${end ? 'end' : ''}`.trim();
    };
    check();
    el.addEventListener('scroll', check, { passive: true });
    const watch = new ResizeObserver(check);
    watch.observe(el);
    for (const child of el.children) watch.observe(child);
    return () => {
      el.removeEventListener('scroll', check);
      watch.disconnect();
    };
  }, [ref]);
}

/** Bring an item to the middle of its sideways scroller. */
export function centreIn(scroller: HTMLElement, item: HTMLElement, smooth: boolean) {
  const left = item.offsetLeft - (scroller.clientWidth - item.offsetWidth) / 2;
  scroller.scrollTo({ left, behavior: smooth && !calmMotion() ? 'smooth' : 'instant' });
}

/** Scroll the nearest panel, and only that, until an item sits in the middle of it. */
export function reveal(item: HTMLElement) {
  let panel = item.parentElement;
  while (panel && !/auto|scroll|hidden/.test(getComputedStyle(panel).overflowY)) {
    panel = panel.parentElement;
  }
  if (!panel) return;
  const box = panel.getBoundingClientRect();
  const at = item.getBoundingClientRect();
  if (at.top >= box.top && at.bottom <= box.top + panel.clientHeight) return;
  panel.scrollTop += at.top - box.top - (panel.clientHeight - at.height) / 2;
}
