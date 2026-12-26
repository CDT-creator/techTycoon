import { type CSSProperties, memo, useLayoutEffect, useRef } from 'react';
import { starters } from '../../design/presets';
import type { Company, PhoneDesign } from '../../design/types';
import { onColour } from '../kit';
import { centreIn, groupKeys, useEdges } from '../kit/shared';
import { Photo } from './Photo';

interface StartersProps {
  value: string;
  company: Company | null;
  onPick(design: PhoneDesign): void;
}

/** Nineteen finished phones from 2007 to 2026, each photographed in front of its own colour. */
export const Starters = memo(function Starters({ value, company, onPick }: StartersProps) {
  const row = useRef<HTMLDivElement>(null);
  useEdges(row);
  const settled = useRef(false);
  useLayoutEffect(() => {
    const on = row.current!.querySelector<HTMLElement>('[aria-checked=true]');
    if (on) centreIn(row.current!, on, settled.current);
    settled.current = true;
  }, [value]);
  return (
    <div
      ref={row}
      className="home-starters k-scroller"
      role="radiogroup"
      aria-label="Finished designs"
      onKeyDown={groupKeys}
    >
      {starters.map((d) => {
        const style = { '--set': d.backdrop, '--on-set': onColour(d.backdrop) } as CSSProperties;
        const on = d.id === value;
        return (
          <button
            key={d.id}
            type="button"
            data-item
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onPick(d)}
          >
            <span className="home-poster-card" style={style}>
              <Photo design={d} company={company} view="back" width={240} height={300} />
            </span>
            <span className="home-starter-name">
              <b>{d.name}</b>
              <span className="figure">{d.year}</span>
            </span>
            <span>{d.tagline}</span>
          </button>
        );
      })}
    </div>
  );
});
