import { ArrowLeft } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { useBack } from '../../app/back';
import { sound } from '../../audio';
import { cx, IconButton } from '../kit';
import { focusIfLost } from '../kit/shared';

interface PanelProps {
  title: string;
  /** One plain line under it. */
  lead?: ReactNode;
  /** Stays at the foot, whatever is scrolled. */
  foot?: ReactNode;
  /** The way back from a decision that is not taken after all. */
  onBack?(): void;
  className?: string;
  children: ReactNode;
}

/** What every page has: its heading, its content, and the buttons at its foot. */
export function Panel({ title, lead, foot, onBack, className, children }: PanelProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  // The button that led here may have gone with the last page.
  useEffect(() => focusIfLost(heading.current!), [title]);
  const leave = () => {
    sound('close');
    onBack?.();
  };
  useBack(onBack ? leave : null);
  return (
    <section
      id="product-panel"
      className={cx('lab-side product-side', className)}
      role="tabpanel"
      aria-label={title}
      data-clear
    >
      <header className="product-head">
        {onBack && <IconButton label="Leave it as it is" icon={ArrowLeft} onClick={leave} />}
        <div>
          <h2 ref={heading}>{title}</h2>
          {lead && <p>{lead}</p>}
        </div>
      </header>
      <div className="lab-side-body">{children}</div>
      {foot && <footer className="product-foot">{foot}</footer>}
    </section>
  );
}
