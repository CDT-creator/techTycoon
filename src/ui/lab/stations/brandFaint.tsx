import type { ReactNode } from 'react';
import { sound } from '../../../audio';
import { logoTrouble } from '../../design/logoCheck';
import { Button } from '../../kit';
import type { StationProps } from '../station';

interface FaintLogoProps extends Pick<StationProps, 'design' | 'edit' | 'look'> {
  /** Said in the same place while the logo can be seen. */
  children?: ReactNode;
}

/** Speaks up when the logo would be lost against the back, and offers to put it right. */
export function FaintLogo({ design, edit, look, children }: FaintLogoProps) {
  const trouble = logoTrouble(design);
  if (!trouble) return children && <div className="logo-says">{children}</div>;
  return (
    <div className="logo-says" data-faint role="status">
      <p>{trouble.text}</p>
      <Button
        size="s"
        onClick={() => {
          sound('success');
          edit(trouble.fix.apply, 'brand.fix', `Made the logo on ${design.name} easier to see`);
          look('back');
        }}
      >
        {trouble.fix.label}
      </Button>
    </div>
  );
}
