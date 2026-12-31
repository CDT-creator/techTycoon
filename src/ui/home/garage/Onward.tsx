import {
  ArrowRight,
  CopyPlus,
  FileCheck,
  History,
  type LucideIcon,
  Play,
  Plus,
} from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { type Business, progressOf, standingOf } from '../../../business';
import type { PhoneDesign } from '../../../design/types';
import { sound } from '../../../audio';
import { cx, Icon } from '../../kit';
import { SavesDialog } from '../../saves';
import { goBackTo } from './goBack';
import { bringToToday, drawNewPhone, drawNextModel, go, letDaysPass, look, openPage } from './go';
import { StartDevelopment } from './StartDevelopment';
import type { Next } from './next';
import { wordsFor } from './words';

interface OnwardProps {
  next: Next;
  bench: PhoneDesign | undefined;
  business: Business;
  onJob(): void;
}

/** The one thing to do next, large, and above it the other way on. */
export function Onward({ next, bench, business, onJob }: OnwardProps) {
  const [starting, setStarting] = useState<PhoneDesign | null>(null);
  const [saves, setSaves] = useState(false);
  const { small, large } = wordsFor(next, business);
  const act = () => {
    switch (next.do) {
      case 'goBack':
        return goBackTo(next.copy);
      case 'companies':
        sound('open');
        return setSaves(true);
      case 'look':
        return look(next.showing);
      case 'answer':
        return go({ name: next.stop });
      case 'run':
        return letDaysPass();
      case 'watch':
        sound('open');
        return onJob();
      case 'restock':
        return openPage(next.design);
      case 'carryOn':
        return go({ name: 'design', id: next.design.id });
      case 'develop':
        sound('open');
        return setStarting(next.design);
      case 'bringUp':
        return bringToToday(next.design);
      case 'draw':
        return drawNewPhone();
    }
  };
  const share =
    business.project && (next.do === 'watch' || next.do === 'run')
      ? progressOf({ business, project: business.project }).share
      : null;
  return (
    <div className="garage-go" data-clear>
      <Aside next={next} bench={bench} business={business} />
      <button
        type="button"
        className={cx('garage-main', next.do === 'watch' && 'garage-watch')}
        data-next={next.do}
        style={share === null ? undefined : ({ '--share': share } as CSSProperties)}
        onClick={act}
      >
        <span>
          {small} <b dir="auto">{large}</b>
        </span>
        {next.do !== 'watch' && <Icon of={iconFor(next)} size={22} />}
      </button>
      {starting && (
        <StartDevelopment design={starting} business={business} onClose={() => setStarting(null)} />
      )}
      <SavesDialog open={saves} onClose={() => setSaves(false)} />
    </div>
  );
}

const iconFor = (next: Next): LucideIcon =>
  next.do === 'run' ? Play : isStuck(next) ? History : ArrowRight;
const isStuck = (next: Next) => next.do === 'goBack' || next.do === 'companies';

/** The second way on. Where something waits for an answer there is none. */
function Aside({ next, bench, business }: Pick<OnwardProps, 'next' | 'bench' | 'business'>) {
  if (next.do === 'look' || next.do === 'answer' || isStuck(next)) return null;
  if (next.do === 'develop')
    return (
      <button type="button" onClick={() => go({ name: 'design', id: next.design.id })}>
        <Icon of={FileCheck} size={20} />
        Read its sheet
      </button>
    );
  if (next.do !== 'draw')
    return (
      <button type="button" onClick={drawNewPhone}>
        <Icon of={Plus} size={20} />
        New phone
      </button>
    );
  if (!bench) return null;
  const standing = standingOf(bench, business);
  if (standing === 'selling' || standing === 'sold')
    return (
      <button type="button" onClick={() => drawNextModel(bench)}>
        <Icon of={CopyPlus} size={20} />
        The next model
      </button>
    );
  return (
    <button type="button" onClick={() => go({ name: 'design', id: bench.id })}>
      <Icon of={FileCheck} size={20} />
      <span dir="auto">See {bench.name}</span>
    </button>
  );
}
