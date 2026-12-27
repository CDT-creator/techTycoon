import { Lock, PenLine } from 'lucide-react';
import { type ComponentType, useEffect, useRef, useState } from 'react';
import { sound } from '../../audio';
import { figuresOf } from '../design/figures';
import { Button, Icon } from '../kit';
import { calmMotion, groupKeys } from '../kit/shared';
import { Buyers } from './sheet/Buyers';
import { Checks } from './sheet/Checks';
import { Costs } from './sheet/Costs';
import type { SheetProps } from './sheet/sections';
import { Signing } from './sheet/Signing';
import { Spec } from './sheet/Spec';
import './sheet/sheet.css';

const PARTS: { id: string; label: string; Part: ComponentType<SheetProps> }[] = [
  { id: 'buyers', label: 'Buyers', Part: Buyers },
  { id: 'checks', label: 'Checks', Part: Checks },
  { id: 'cost', label: 'Cost', Part: Costs },
  { id: 'spec', label: 'Parts', Part: Spec },
  { id: 'sign', label: 'Sign', Part: Signing },
];

/**
 * The pre-flight sheet: one long page about the design before any money is spent,
 * with its headings along the top, and the line to sign on at the end.
 */
export function SheetPanel(props: SheetProps) {
  const { design } = props;
  const page = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState('buyers');
  const stops = figuresOf(design).problems.filter((p) => p.level === 'stop').length;
  const signed = design.stage === 'locked';

  const partOf = (id: string) => page.current!.querySelector<HTMLElement>(`[data-part=${id}]`)!;
  const show = (id: string) =>
    page.current!.scrollTo({
      // Just past the line above it. The first part has none.
      top: id === 'buyers' ? 0 : partOf(id).offsetTop + 6,
      behavior: calmMotion() ? 'instant' : 'smooth',
    });
  const jump = (id: string) => {
    sound('tap');
    show(id);
  };
  // The seal goes on with the whole paper in sight.
  const wasSigned = useRef(signed);
  useEffect(() => {
    if (signed && !wasSigned.current) show('sign');
    wasSigned.current = signed;
  }, [signed]);
  const follow = () => {
    const { scrollTop, clientHeight, scrollHeight } = page.current!;
    const end = scrollTop + clientHeight >= scrollHeight - 4;
    const passed = PARTS.filter(({ id }) => partOf(id).offsetTop <= scrollTop + 40);
    setAt(end ? 'sign' : (passed.at(-1)?.id ?? 'buyers'));
  };
  return (
    <section
      id="lab-panel"
      className="lab-side flight"
      role="tabpanel"
      aria-label="Pre-flight sheet"
    >
      <header className="lab-side-top">
        <h2>Pre-flight sheet</h2>
        {signed ? (
          <button type="button" className="flight-signed" onClick={() => jump('sign')}>
            <Icon of={Lock} size={16} />
            Signed
          </button>
        ) : stops ? (
          <button type="button" className="flight-stops" onClick={() => jump('checks')}>
            {stops === 1 ? 'One thing stops it' : `${stops} things stop it`}
          </button>
        ) : (
          <Button kind="primary" size="s" icon={PenLine} onClick={() => jump('sign')}>
            Sign it
          </Button>
        )}
      </header>
      <div
        className="lab-pages"
        role="tablist"
        aria-label="Parts of the sheet"
        onKeyDown={(e) => groupKeys(e)}
      >
        {PARTS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            data-item
            aria-selected={at === id}
            tabIndex={at === id ? 0 : -1}
            onClick={() => jump(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div ref={page} className="lab-side-body flight-page" onScroll={follow}>
        {PARTS.map(({ id, Part }) => (
          <div key={id} data-part={id} className="flight-part">
            <Part {...props} />
          </div>
        ))}
      </div>
    </section>
  );
}
