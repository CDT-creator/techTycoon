import { useEffect, useRef } from 'react';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { toast } from '../kit';
import { figuresOf } from './figures';
import type { EditPhone } from './panel';
import type { SectionId } from './sectionIds';

/** Long enough that sliding past a problem and on again says nothing. */
const SETTLE = 500;

const stopsOf = (design: PhoneDesign) =>
  figuresOf(design).problems.filter((p) => p.level === 'stop');

/**
 * Engineering speaks up when a choice has just made the phone impossible to
 * build, wherever in the menus it was made, and offers the remedy.
 */
export function useWarnings(design: PhoneDesign, edit: EditPhone, open: SectionId) {
  const known = useRef(new Set(stopsOf(design).map((p) => p.title)));
  useEffect(() => {
    const timer = setTimeout(() => {
      const stops = stopsOf(design);
      const fresh = stops.find((p) => !known.current.has(p.title));
      known.current = new Set(stops.map((p) => p.title));
      // After an undo the player already knows, and some pages say it themselves.
      if (!fresh || useGame.getState().future.length) return;
      if (open === 'report' || (open === 'shape' && fresh.group === 'body')) return;
      sound('error');
      const { title, fix } = fresh;
      const mend = () => {
        sound('success');
        edit(
          fix!.apply,
          `fix:${title}`,
          `Solved a problem on ${design.name}: ${title.toLowerCase()}`,
        );
      };
      toast({ text: `${title}.`, action: fix && { label: fix.label, run: mend } });
    }, SETTLE);
    return () => clearTimeout(timer);
  }, [design, edit, open]);
}
