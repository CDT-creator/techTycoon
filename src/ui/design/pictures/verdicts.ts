import type { Problem } from '../../../design/engineering';
import type { PhoneDesign } from '../../../design/types';
import { figuresOf } from '../figures';

/** Cards already say when something arrives. */
const LATER = 'Not invented yet';

/** What a change would make impossible to build that is fine now. */
export function newStop(
  design: PhoneDesign,
  change: (d: PhoneDesign) => PhoneDesign,
): Problem | undefined {
  const known = figuresOf(design).problems.map((p) => p.title);
  return figuresOf(change(design)).problems.find(
    (p) => p.level === 'stop' && p.title !== LATER && !known.includes(p.title),
  );
}

/** Short words for what rules a choice out, by the title engineering gives it. */
export const SHORT: Record<string, string> = {
  'The front camera has no space': 'Needs a border for the camera',
  'The face scanner has no space': 'Needs a notch or a pill',
  'The camera cannot hide under this screen': 'Needs a flexible OLED',
  'The reader cannot see through this screen': 'Needs a flexible OLED',
  'The reader has no home button': 'Needs a round or pill button',
  'The front button does not fit': 'Needs a taller lower border',
  'The charging port is too tall': 'Needs a thicker body',
  'The headphone socket is too tall': 'Needs a thicker body',
  'The stylus does not fit': 'Needs a larger body',
  'There is no way to charge it': 'Needs wireless charging',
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
