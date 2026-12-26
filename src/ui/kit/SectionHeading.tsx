import type { ReactNode } from 'react';
import { cx } from './shared';

export interface SectionHeadingProps {
  title: string;
  /** One line under the title. */
  hint?: string;
  /** A button or figure at the end of the line. */
  action?: ReactNode;
  /** For groups inside a section. */
  small?: boolean;
}

export function SectionHeading({ title, hint, action, small }: SectionHeadingProps) {
  const Title = small ? 'h3' : 'h2';
  return (
    <header className={cx('k-heading', small && 'k-heading-small')}>
      <div>
        <Title>{title}</Title>
        {hint && <p>{hint}</p>}
      </div>
      {action}
    </header>
  );
}
