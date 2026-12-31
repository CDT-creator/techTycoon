import { useCallback, useEffect } from 'react';
import { useCovered } from '../../../app/overlay';
import { sound } from '../../../audio';
import { type Business, type Happening, INTEREST, owed } from '../../../business';
import { useGame } from '../../../state/store';
import { toast } from '../../kit';
import { putOnBench } from '../starting';
import { look } from './go';

/** A moment to see that the clock has stopped before the paper comes through the door. */
const PAPER = 650;

/** What a day brings is heard, and said where nothing on the wall would say it. */
export function useStops() {
  return useCallback((happenings: Happening[]) => {
    const name = (id: string) => useGame.getState().designs.find((d) => d.id === id)?.name ?? '';
    for (const h of happenings) {
      if (h.kind === 'stop' || h.kind === 'launch') {
        // It has grown since the player last looked, so it goes back under the lamp.
        putOnBench(h.design);
        sound('success');
      }
      if (h.kind === 'closed') sound('success');
      if (h.kind === 'soldOut') {
        sound('error');
        toast({ text: `The last ${name(h.design)} is sold, and people still ask for it.` });
      }
      if (h.kind === 'ready') sound('reveal');
      if (h.kind === 'arrived')
        toast({ text: `${h.units.toLocaleString('en-GB')} more of ${name(h.design)} are here.` });
    }
  }, []);
}

/** The company that was last looked at, and whether it owed anything. An order is signed elsewhere. */
let known = { seed: NaN, owes: false };

/** Says once that the bank has stepped in, whether a bill of the day or an order took the last of the money. */
export function useBank(business: Business) {
  const { seed } = business;
  const owes = owed(business) > 0;
  useEffect(() => {
    const news = known.seed === seed && owes && !known.owes;
    known = { seed, owes };
    if (!news) return;
    sound('error');
    toast({
      text: `The money has run out, so the bank has stepped in. It wants ${INTEREST * 100}% a month.`,
    });
  }, [seed, owes]);
}

/** The paper comes by itself: a real first, and the news of a new year. Everything else waits for a tap. */
export function usePaper({ showing }: Business) {
  const covered = useCovered();
  const kind = showing[0]?.kind;
  const paper = !covered && (kind === 'first' || kind === 'year');
  useEffect(() => {
    if (!paper) return undefined;
    const timer = setTimeout(() => look(useGame.getState().business!.showing[0]!), PAPER);
    return () => clearTimeout(timer);
  }, [paper]);
}
