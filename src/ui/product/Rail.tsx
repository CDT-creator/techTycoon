import { sound } from '../../audio';
import { groupKeys } from '../kit/shared';
import { type ObjectId, objects } from '../lab/objects';
import type { PageId } from './page';

const PAGES: { id: PageId; label: string; picture: ObjectId }[] = [
  { id: 'end', label: 'The end', picture: 'hourglass' },
  { id: 'sales', label: 'Sales', picture: 'forecast' },
  { id: 'money', label: 'Money', picture: 'cash' },
  { id: 'reviews', label: 'Reviews', picture: 'news' },
  { id: 'phone', label: 'Phone', picture: 'sheet' },
];

interface RailProps {
  page: PageId;
  /** Its sale is over, so there is an end to tell. */
  closed: boolean;
  onOpen(page: PageId): void;
}

/** The pages of a phone, where the lab has its benches. */
export function Rail({ page, closed, onOpen }: RailProps) {
  return (
    <nav className="lab-rail product-rail" aria-label="About this phone">
      <div role="tablist" aria-orientation="vertical" onKeyDown={(e) => groupKeys(e)}>
        {PAGES.filter(({ id }) => closed || id !== 'end').map(({ id, label, picture }) => (
          <button
            key={id}
            type="button"
            role="tab"
            data-item
            aria-selected={id === page}
            aria-controls="product-panel"
            tabIndex={id === page ? 0 : -1}
            onClick={() => {
              sound('open');
              onOpen(id);
            }}
          >
            <img src={objects[picture]} alt="" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
