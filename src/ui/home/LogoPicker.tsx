import { memo, useLayoutEffect, useRef } from 'react';
import { catalog } from '../../design/catalog';
import type { Hex } from '../../design/types';
import { FONT, monogram } from '../../three/logo';
import { onColour } from '../kit';
import { centreIn, groupKeys, useEdges } from '../kit/shared';

interface LogoPickerProps {
  value: string;
  /** Company name, for the letters of the monogram. */
  name: string;
  colour: Hex;
  onChange(id: string): void;
}

/** The letters first, then every mark in the set, in two rows that scroll sideways. */
export const LogoPicker = memo(function LogoPicker(p: LogoPickerProps) {
  const row = useRef<HTMLDivElement>(null);
  useEdges(row);
  useLayoutEffect(() => {
    const on = row.current!.querySelector<HTMLElement>('[aria-checked=true]');
    if (on) centreIn(row.current!, on, false);
    // Only where it opens; after that the player scrolls.
  }, []);
  const logos = [{ id: 'monogram', name: 'Initials' }, ...catalog.logos];
  return (
    <div
      ref={row}
      className="home-logos k-scroller"
      role="radiogroup"
      aria-label="Logo"
      onKeyDown={groupKeys}
    >
      {logos.map((l) => {
        const on = l.id === p.value;
        return (
          <button
            key={l.id}
            type="button"
            data-item
            role="radio"
            aria-checked={on}
            aria-label={l.name}
            title={l.name}
            tabIndex={on ? 0 : -1}
            style={on ? { background: p.colour, color: onColour(p.colour) } : undefined}
            onClick={() => p.onChange(l.id)}
          >
            <Mark logo={l.id} name={p.name} />
          </button>
        );
      })}
    </div>
  );
});

/** A company's mark in the colour of the text around it. */
export function Mark({ logo, name, size = 32 }: { logo: string; name: string; size?: number }) {
  const path = catalog.logos.find((l) => l.id === logo)?.path;
  const letters = monogram(name);
  return (
    <svg className="home-mark" viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      {path ? (
        <path d={path} />
      ) : (
        <text x="50" y="50" dy="0.355em" fontSize={letterSize(letters)}>
          {letters}
        </text>
      )}
    </svg>
  );
}

let ruler: CanvasRenderingContext2D | null = null;
/** Letters fill the square as far as they do on the phone itself. */
function letterSize(letters: string): number {
  ruler ??= document.createElement('canvas').getContext('2d')!;
  ruler.font = `700 100px ${FONT}`;
  return Math.min(9400 / ruler.measureText(letters).width, 118);
}
