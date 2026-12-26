import type { ReactNode } from 'react';

export interface EmptyProps {
  /** A drawing or an icon. */
  picture?: ReactNode;
  title: string;
  children?: ReactNode;
  /** Usually one Button. */
  action?: ReactNode;
}

/** What to show when there is nothing here yet, and what to do about it. */
export function Empty({ picture, title, children, action }: EmptyProps) {
  return (
    <div className="k-empty">
      {picture && (
        <div className="k-empty-pic" aria-hidden>
          {picture}
        </div>
      )}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
