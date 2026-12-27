import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useStudio } from '../../app/studio';

/** The phone is never squeezed into less height than this. The sheet covers it instead. */
const LEAST = 120;
const GAP = 8;
/** Floor in front of the phone, so it is seen to stand on something. */
const FLOOR = 26;
/** How far the picture runs under the panel beside it. As in device.css. */
const UNDER = 24;

/**
 * Keeps the phone clear of the words and the buttons: beside them on a phone held
 * sideways, between them over a sheet. While the sheet moves this runs on every
 * frame, so it writes to the studio and to two elements, never to React.
 */
export function useHero(wide: boolean) {
  const { studio } = useStudio();
  const title = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const sheet = useRef(0);

  const place = useCallback(() => {
    if (!title.current || !tools.current) return;
    if (wide) {
      title.current.removeAttribute('data-away');
      tools.current.removeAttribute('data-away');
      tools.current.style.transform = '';
      studio?.setPadding(GAP, FLOOR, title.current.offsetWidth, tools.current.offsetWidth + UNDER);
      return;
    }
    const room = title.current.parentElement!.offsetHeight;
    const top = title.current.offsetHeight + GAP;
    const under = sheet.current + tools.current.offsetHeight + GAP;
    studio?.setPadding(top, Math.max(0, Math.min(under, room - top - LEAST)));
    tools.current.style.transform = `translateY(${-sheet.current}px)`;
    const free = room - sheet.current;
    title.current.toggleAttribute('data-away', free < title.current.offsetHeight * 0.75);
    tools.current.toggleAttribute('data-away', free < top + tools.current.offsetHeight + LEAST / 2);
  }, [studio, wide]);

  useLayoutEffect(() => {
    const watch = new ResizeObserver(place);
    for (const el of [title.current!, tools.current!, title.current!.parentElement!])
      watch.observe(el);
    place();
    return () => watch.disconnect();
  }, [place]);
  // Leave the set as it was found.
  useEffect(() => () => studio?.setPadding(0, 0), [studio]);

  const onHeight = useCallback(
    (height: number) => {
      sheet.current = height;
      place();
    },
    [place],
  );
  return { title, tools, onHeight };
}
