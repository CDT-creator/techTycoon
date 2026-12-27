import { type Facts, figures, type Figures, imperial, measure } from '../../design/engineering';
import type { PhoneDesign } from '../../design/types';
import { type Settings, useGame } from '../../state/store';

const worked: Record<Settings['units'], WeakMap<PhoneDesign, Figures>> = {
  metric: new WeakMap(),
  imperial: new WeakMap(),
};
const measured = new WeakMap<PhoneDesign, Facts>();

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
  const { units } = useGame.getState().settings;
  let f = worked[units].get(design);
  if (!f)
    worked[units].set(
      design,
      (f = units === 'metric' ? figures(design) : inInches(figures(design))),
    );
  return f;
}

/** The plain measurements behind the figures, also worked out once. */
export function factsOf(design: PhoneDesign): Facts {
  let f = measured.get(design);
  if (!f) measured.set(design, (f = measure(design)));
  return f;
}
