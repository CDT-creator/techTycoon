import { PackageOpen } from 'lucide-react';
import { memo } from 'react';
import { sound } from '../../audio';
import type { PhoneDesign } from '../../design/types';
import { useGame } from '../../state/store';
import { CategoryRail, Icon } from '../kit';
import { figuresOf } from './figures';
import type { SectionId } from './sectionIds';
import { categoriesOf } from './sections';

interface RailProps {
  design: PhoneDesign;
  open: SectionId;
  onOpen(section: SectionId): void;
  /** Id of the panel below it. */
  controls: string;
  /** Put the next step at the end of the row. */
  next: boolean;
}

/**
 * The sections with their live pictures. Give it a deferred design: the pictures
 * may then lag a slider by a frame or two instead of holding it up.
 */
export const Rail = memo(function Rail({ design, open, onOpen, controls, next }: RailProps) {
  const company = useGame((s) => s.company);
  return (
    <div className="design-head">
      <CategoryRail
        label="Parts of the phone"
        items={categoriesOf(design, company, figuresOf(design))}
        value={open}
        onChange={onOpen}
        controls={controls}
      />
      {next && <BoxButton id={design.id} />}
    </div>
  );
});

/** The way on, once the phone is right. */
export function BoxButton({ id }: { id: string }) {
  const go = useGame((s) => s.go);
  return (
    <button
      type="button"
      className="design-next"
      onClick={() => {
        sound('open');
        go({ name: 'box', id });
      }}
    >
      <Icon of={PackageOpen} size={26} />
      <span>Design the box</span>
    </button>
  );
}
