import { useEffect } from 'react';
import { useStudio } from '../../../app/studio';
import { putOnScreen, type Show } from '../../../three/phone/screen';
import { paintTestCard } from '../../design/pictures/testCard';

/** For judging a panel: a photograph, clean colours, greys and fine print, from close by. */
export const testCard: Show = { name: 'test card', paint: paintTestCard, close: true };

/**
 * Puts a test picture on the screen of the phone on the bench while the page is
 * open. Null shows the lock screen. Its name says when it has changed.
 */
export function useShow(show: Show | null) {
  const { studio } = useStudio();
  useEffect(() => {
    if (!studio) return;
    putOnScreen(show, studio.stage);
    studio.invalidate();
    // The name says everything about how it is painted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio, show?.name, show?.close]);
  useEffect(
    () => () => {
      if (!studio) return;
      putOnScreen(null, studio.stage);
      studio.invalidate();
    },
    [studio],
  );
}
