import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cx, Icon } from './shared';

export interface ButtonProps extends ComponentProps<'button'> {
  kind?: 'primary' | 'quiet' | 'danger';
  size?: 's' | 'm' | 'l';
  icon?: LucideIcon;
  /** Shown after the words, for example an arrow. */
  iconEnd?: LucideIcon;
  /** Fill the width available. */
  wide?: boolean;
}

export function Button({
  kind = 'quiet',
  size = 'm',
  icon,
  iconEnd,
  wide,
  className,
  children,
  ...rest
}: ButtonProps) {
  const glyph = size === 's' ? 18 : 20;
  return (
    <button
      type="button"
      className={cx('k-btn', `k-btn-${kind}`, `k-btn-${size}`, wide && 'k-wide', className)}
      {...rest}
    >
      {icon && <Icon of={icon} size={glyph} />}
      {children && <span>{children}</span>}
      {iconEnd && <Icon of={iconEnd} size={glyph} />}
    </button>
  );
}
