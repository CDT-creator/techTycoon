import { type ReactNode, useLayoutEffect, useRef } from 'react';

/** Words on a button that make way for shorter ones, instead of being cut off, when there is no room. */
export function Fitting({ long, short }: { long: ReactNode; short: string }) {
  const words = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const root = words.current!;
    const first = root.firstElementChild!;
    const check = () => {
      root.removeAttribute('data-short');
      root.toggleAttribute('data-short', first.scrollWidth > first.clientWidth + 1);
    };
    check();
    const watch = new ResizeObserver(check);
    watch.observe(root.closest('button')!);
    return () => watch.disconnect();
  }, [long]);
  return (
    <span ref={words} className="home-fit">
      <span>{long}</span>
      <span>{short}</span>
    </span>
  );
}
