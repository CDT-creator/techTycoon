import type { ReactNode } from 'react';

interface RowProps {
  name: string;
  /** What it does, or where it cannot do it. */
  hint?: string;
  children: ReactNode;
}
/** One thing to choose, with its name before it. */
export function Row({ name, hint, children }: RowProps) {
  return (
    <section className="dev-row" aria-label={name}>
      <h3>{name}</h3>
      <div>
        {children}
        {hint && <p className="k-hint">{hint}</p>}
      </div>
    </section>
  );
}
