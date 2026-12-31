import { useState } from 'react';
import { MARKER } from './marker';
import { Luck } from './pages/Luck';
import { Look } from './pages/Look';
import { Stock } from './pages/Stock';
import { Time } from './pages/Time';

const PAGES = {
  time: { name: 'Time', page: <Time /> },
  stock: { name: 'Money, parts', page: <Stock /> },
  luck: { name: 'Luck', page: <Luck /> },
  look: { name: 'Look inside', page: <Look /> },
} as const;
type PageId = keyof typeof PAGES;

/** The page that was open last. Kept while the game is open, because a test is seldom made once. */
let last: PageId = 'time';

export function Panel() {
  const [open, setOpen] = useState(last);
  return (
    <div className="dev-panel dev-pages" data-marker={MARKER}>
      <nav aria-label="Pages of dev mode">
        {(Object.keys(PAGES) as PageId[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-current={id === open ? 'page' : undefined}
            onClick={() => {
              last = id;
              setOpen(id);
            }}
          >
            {PAGES[id].name}
          </button>
        ))}
      </nav>
      <div className="dev-page" key={open}>
        {PAGES[open].page}
      </div>
    </div>
  );
}
