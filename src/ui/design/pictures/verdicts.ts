import { useDeferredValue, useMemo } from 'react';
import type { Problem } from '../../../design/engineering';
import { TOO_NEW } from '../../../design/engineering/problems/rules';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../figures';

/** What a change would make impossible to build that is fine now. */
export function newStop(
  design: PhoneDesign,
  change: (d: PhoneDesign) => PhoneDesign,
): Problem | undefined {
  const known = figuresOf(design).problems.map((p) => p.title);
  return figuresOf(change(design)).problems.find(
    (p) => p.level === 'stop' && p.title !== TOO_NEW && !known.includes(p.title),
  );
}

/** Short words for what rules a choice out, by the title engineering gives it. */
export const SHORT: Record<string, string> = {
  'The front camera has no space': 'Needs a border for the camera',
  'The face scanner has no space': 'Needs a notch or a pill',
  'The camera cannot hide under this screen': 'Needs a flexible OLED',
  'The reader cannot see through this screen': 'Needs an OLED',
  'The reader has no home button': 'Needs a round or pill button',
  'The front button does not fit': 'Needs a taller lower border',
  'The charging port is too tall': 'Needs a thicker body',
  'The headphone socket is too tall': 'Needs a thicker body',
  'The stylus does not fit': 'Needs a larger body',
  'There is no way to charge it': 'Needs wireless charging',
  'The plug cannot carry that much': 'Needs slower charging',
  'No network answers it': 'Its last mast went dark',
  'A fan lets water in': 'The fan needs open vents',
  'A back that comes off lets water in': 'The back has to be glued on',
  'This back cannot be clipped on': 'The back has to be glued on',
  'The sliding cover hides only one lens': 'Covers one lens only',
  'The back blocks wireless charging': 'The back would block it',
  'The insides do not fit': 'Needs more room inside',
  'There is not enough room along the edge': 'No room along the edge',
  'The camera is too large for the back': 'Too big for this back',
};
export interface Verdict {
  /** It can be chosen, but something else then has to give. */
  tag?: string;
  /** The only remedy would be to choose something else. */
  blocked?: string;
}
/** Asks engineering about a choice that has not been made yet. `kept` reads the choice. */
export function verdict(
  design: PhoneDesign,
  change: (d: PhoneDesign) => PhoneDesign,
  kept: (d: PhoneDesign) => unknown,
): Verdict {
  const problem = newStop(design, change);
  if (!problem) return {};
  const words = SHORT[problem.title] ?? problem.title;
  const chosen = kept(change(design));
  const undone = !problem.fix || kept(problem.fix.apply(change(design))) !== chosen;
  return undone ? { blocked: words } : { tag: words };
}
/** The same for a whole list of options. */
export const verdicts = <T extends { id: string }>(
  options: readonly T[],
  ask: (option: T) => Verdict,
): Map<string, Verdict> => new Map(options.map((o) => [o.id, ask(o)]));

const FINE: Verdict = {};
/**
 * The same for a page, a moment after the design has changed: engineering looks at every
 * option, which would hold up the answer to a tap and the opening of the page. `fit` and
 * `kept` only say which field the list is about.
 */
export function useVerdicts<T extends { id: string }>(
  design: PhoneDesign,
  options: readonly T[],
  fit: (id: string) => (d: PhoneDesign) => PhoneDesign,
  kept: (d: PhoneDesign) => unknown,
): (option: T) => Verdict {
  const settled = useDeferredValue<PhoneDesign | null>(design, null);
  const rules = useMemo(
    () => settled && verdicts(options, (o) => verdict(settled, fit(o.id), kept)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settled, options],
  );
  return (o) => rules?.get(o.id) ?? FINE;
}
