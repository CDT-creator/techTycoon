import { useEffect, useRef } from 'react';
import { sound } from '../../audio';
import type { Problem } from '../../design/engineering';
import { stationOf } from '../../design/stations';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { toast } from '../kit';
import { figuresOf } from './figures';
import type { EditPhone } from './panel';

/** Long enough that sliding past a problem and on again says nothing. */
const SETTLE = 500;

const stopsOf = (design: PhoneDesign) =>
  figuresOf(design).problems.filter((p) => p.level === 'stop');

/** A signed design that is changed after all is a draft again, and that should be said. */
function useReopened({ stage, name }: PhoneDesign, open: string) {
  const was = useRef(stage);
  useEffect(() => {
    const before = was.current;
    was.current = stage;
    if (before !== 'locked' || stage === 'locked' || open === 'sheet') return;
    sound('open');
    toast({ text: `${name} is open again. It will want a new signature.` });
  }, [stage, name, open]);
}

/**
 * The page in front of the player says some things itself, in red and with a remedy:
 * whatever its own bench can solve, the thickness on the drawing board, and what no
 * longer fits beside the battery.
 */
const saidThere = ({ group, title }: Problem, open: string) =>
  open === 'sheet' ||
  open === stationOf(group, title) ||
  (group === 'body' && (open === 'drawing' || open === 'power'));

/**
 * Engineering speaks up when a choice has just made the phone impossible to
 * build, wherever in the menus it was made, and offers the remedy. It takes its
 * words back as soon as the trouble is gone, or once the page itself says them.
 */
export function useWarnings(design: PhoneDesign, edit: EditPhone, open: string) {
  useReopened(design, open);
  const known = useRef(new Set(stopsOf(design).map((p) => p.title)));
  const said = useRef<{ problem: Problem; takeBack(): void } | null>(null);
  useEffect(() => {
    const stops = stopsOf(design);
    const last = said.current?.problem;
    if (last && (saidThere(last, open) || !stops.some((p) => p.title === last.title))) {
      said.current!.takeBack();
      said.current = null;
    }
    const timer = setTimeout(() => {
      const fresh = stops.find((p) => !known.current.has(p.title));
      known.current = new Set(stops.map((p) => p.title));
      // After an undo the player already knows.
      if (!fresh || useGame.getState().future.length || saidThere(fresh, open)) return;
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
      const takeBack = toast({
        text: `${title}.`,
        action: fix && { label: fix.label, run: mend },
      });
      said.current = { problem: fresh, takeBack };
    }, SETTLE);
    return () => clearTimeout(timer);
  }, [design, edit, open]);
}
