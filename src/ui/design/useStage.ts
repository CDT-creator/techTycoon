import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useStudio } from '../../app/studio';

/** The phone is never squeezed into less height than this. A tall sheet covers it instead. */
const LEAST = 130;
const GAP = 12;

/**
 * Keeps the phone in the middle of the space between the top bar and the sheet,
 * and the view buttons just above the sheet. Runs on every frame of a drag, so
 * it writes straight to the studio and to one element.
 */
export function useStage() {
  const { studio } = useStudio();
  const top = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const size = useRef({ top: 0, tools: 0, sheet: 0, room: 0 });

  const place = useCallback(() => {
    const s = size.current;
    studio?.setPadding(s.top, Math.max(GAP, Math.min(s.sheet, s.room - s.top - LEAST)));
    if (!tools.current) return;
    tools.current.style.transform = `translateY(${-s.sheet}px)`;
    tools.current.toggleAttribute('data-away', s.room - s.top - s.sheet < s.tools + GAP);
  }, [studio]);

  useLayoutEffect(() => {
    const measure = () => {
      Object.assign(size.current, {
        top: top.current!.offsetHeight,
        tools: tools.current!.offsetHeight,
        room: top.current!.parentElement!.offsetHeight,
      });
      place();
    };
    const watch = new ResizeObserver(measure);
    for (const el of [top.current!, tools.current!, top.current!.parentElement!]) watch.observe(el);
    measure();
    return () => watch.disconnect();
  }, [place]);
  // Leave the set as it was found.
  useEffect(() => () => studio?.setPadding(0, 0), [studio]);

  const onHeight = useCallback(
    (sheet: number) => {
      size.current.sheet = sheet;
      place();
    },
    [place],
  );
  return { top, tools, onHeight };
}
