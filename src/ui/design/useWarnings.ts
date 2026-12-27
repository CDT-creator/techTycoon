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

/** Takes back one change after the other, up to the one that broke the seal. */
function seal(id: string) {
  sound('undo');
  const { past, undo } = useGame.getState();
  const isOpen = () => useGame.getState().designs.some((d) => d.id === id && d.stage === 'draft');
  for (let steps = past.length; steps > 0 && isOpen(); steps--) undo();
}

/**
 * A signed design that is changed after all is a draft again, and that should be said, with
 * the way back. Whoever reopens it by its own button knows, and there is nothing to undo.
 */
function useReopened({ id, stage, name }: PhoneDesign) {
  const was = useRef(stage);
  const takeBack = useRef<() => void>(undefined);
  useEffect(() => {
    const before = was.current;
    was.current = stage;
    if (stage === 'locked') takeBack.current?.();
    if (before !== 'locked' || stage === 'locked' || !useGame.getState().past.length) return;
    sound('open');
    takeBack.current = toast({
      text: `${name} is open again. It will want a new signature.`,
      action: { label: 'Undo', run: () => seal(id) },
    });
  }, [id, stage, name]);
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
  useReopened(design);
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
