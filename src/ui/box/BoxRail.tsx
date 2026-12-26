import { Gift } from 'lucide-react';
import { memo } from 'react';
import { sound } from '../../audio';
import type { Company, PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { figuresOf } from '../design/figures';
import { CategoryRail, Icon } from '../kit';
import { type BoxSectionId, categoriesOf } from './sections';

interface BoxRailProps {
  design: PhoneDesign;
  company: Company | null;
  open: BoxSectionId;
  onOpen(section: BoxSectionId): void;
  /** Put the next step at the end of the row. */
  next: boolean;
}

/** The sections with their live pictures. */
export const BoxRail = memo(function BoxRail({
  design,
  company,
  open,
  onOpen,
  next,
}: BoxRailProps) {
  return (
    <div className="design-head">
      <CategoryRail
        label="Parts of the box"
        items={categoriesOf(design, company, figuresOf(design).problems)}
        value={open}
        onChange={onOpen}
        controls="box-panel"
      />
      {next && <OpenButton id={design.id} />}
    </div>
  );
});

/** The next step, always in reach. */
export function OpenButton({ id }: { id: string }) {
  const go = useGame((s) => s.go);
  return (
    <button
      type="button"
      className="design-next"
      onClick={() => {
        sound('open');
        go({ name: 'unbox', id });
      }}
    >
      <Icon of={Gift} size={26} />
      <span>Open it</span>
    </button>
  );
}
