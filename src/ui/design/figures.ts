import { type Figures, imperial } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { figuresOf as plainFigures } from '../../design/worked';
import { useGame } from '../../state/store';

export { factsOf } from '../../design/worked';

const translated = new WeakMap<PhoneDesign, Figures>();

/** The same figures, with every sentence in inches and ounces. */
function inInches(f: Figures): Figures {
  const said = <T extends { text: string }>(list: T[]) =>
    list.map((r) => ({ ...r, text: imperial(r.text) }));
  const each = <K extends string, V>(record: Record<K, V>, change: (v: V) => V) =>
    Object.fromEntries(Object.entries<V>(record).map(([k, v]) => [k, change(v)])) as Record<K, V>;
  return {
    ...f,
    scores: each(f.scores, (s) => ({ ...s, reasons: said(s.reasons) })),
    tastes: each(f.tastes, said),
    problems: f.problems.map((p) => ({
      ...p,
      detail: imperial(p.detail),
      ...(p.fix && { fix: { ...p.fix, label: imperial(p.fix.label) } }),
    })),
  };
}

/** The figures of a design as the player reads them, worked out once however many places ask. */
export function figuresOf(design: PhoneDesign): Figures {
  if (useGame.getState().settings.units === 'metric') return plainFigures(design);
  let f = translated.get(design);
  if (!f) translated.set(design, (f = inInches(plainFigures(design))));
  return f;
}
