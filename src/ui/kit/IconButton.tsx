import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cx, Icon } from './shared';

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** Read out, and shown when a mouse rests on it. */
  label: string;
  icon: LucideIcon;
  /** One word in sight under the icon, and in the label too: "Back". Few icons speak for themselves. */
  word?: string;
  /** `plain` on a panel, `solid` for a filled one, `float` over the 3D view. */
  kind?: 'plain' | 'solid' | 'float';
  /** For buttons that stay on: true or false. Leave out for ordinary ones. */
  pressed?: boolean;
}

export function IconButton({
  label,
  icon,
  word,
  kind = 'plain',
  pressed,
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={cx('k-icon', `k-icon-${kind}`, word && 'k-icon-word', className)}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      {...rest}
    >
      <Icon of={icon} size={word ? 20 : 22} />
      {word}
    </button>
  );
}
