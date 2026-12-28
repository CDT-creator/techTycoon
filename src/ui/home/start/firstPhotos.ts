import { useEffect } from 'react';
import type { Company } from '../../../design/types';
import { FIRST_YEAR } from '../../../design/years';
import { develop } from '../Photo';
import { arrivals } from '../years';
import { shotOf, startIn, starts } from './choice';
import { newsShot } from './News';

/** A colour or a mark that has stayed this long is probably the one. */
const SETTLED = 1100;
/** News that can be seen before anybody scrolls. */
const IN_SIGHT = 3;

/**
 * Takes the pictures of the first phones on offer while the player looks at the last page
 * of the opening, so that the next screen has them from the start. One at a time, with
 * room to breathe in between.
 */
export function useFirstPhotos({ founder, name, logo, colour }: Company, ready: boolean) {
  useEffect(() => {
    if (!ready) return undefined;
    let wanted = true;
    const company = { founder, name, logo, colour };
    const timer = setTimeout(async () => {
      const phones = starts.map(({ id }) => shotOf(startIn({ year: FIRST_YEAR }, id), company));
      const news = arrivals({ year: FIRST_YEAR }).slice(0, IN_SIGHT).map(newsShot);
      for (const shot of [...phones, ...news])
        if (wanted) await develop(shot).catch(() => undefined);
    }, SETTLED);
    return () => {
      wanted = false;
      clearTimeout(timer);
    };
  }, [ready, founder, name, logo, colour]);
}
