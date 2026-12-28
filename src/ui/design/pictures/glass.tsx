import { memo, useId } from 'react';
import type { Glass } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';
import { dice } from './painted';

/** A corner of each glass after a year of keys and one bad fall. */
export const GlassPicture = memo(function GlassPicture({
  glass,
  colour,
}: {
  glass: Glass;
  colour: Hex;
}) {
  const id = useId();
  const roll = dice(glass.id.length * 37 + Math.round(glass.scratch * 100));
  const scratches = Array.from({ length: Math.round((1 - glass.scratch) ** 1.4 * 46) }, () => {
    const [x, y, a, l] = [12 + roll() * 84, 12 + roll() * 60, roll() * 3.1, 3 + roll() ** 2 * 26];
    return `M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a) * l * 0.5 + 1).toFixed(1)} ${(Math.sin(a) * l * 0.5 - 1).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}`;
  });
  const damage = Math.max(0, 0.86 - glass.toughness);
  const cracks = Array.from({ length: Math.round(damage * 15) }, (_, i) => {
    let [x, y] = [22, 20];
    const a = 0.12 + (i / Math.max(1, Math.round(damage * 15) - 1)) * 1.35;
    let path = `M${x} ${y}`;
    for (let k = 0; k < 2 + damage * 9; k++) {
      const turn = a + (roll() - 0.5) * 0.8;
      const step = 5 + roll() * 9;
      x += Math.cos(turn) * step;
      y += Math.sin(turn) * step;
      path += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return path;
  });
  const paper = glass.id === 'paperGlass';
  /** Pressed, not touched: it gives way under a nail, and rings run out from there. */
  const pressed = glass.id === 'pressFilm';
  const shine = { clearCoat: 0.07, paperGlass: 0, pressFilm: 0.12 }[glass.id] ?? 0.34;
  return (
    <svg viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <clipPath id={id}>
          <path d="M8 92V26A18 18 0 0 1 26 8H120V92Z" />
        </clipPath>
      </defs>
      <path d="M5 95V25A20 20 0 0 1 25 5H120V95Z" fill="#b9bdc3" />
      <g clipPath={`url(#${id})`}>
        <rect width="120" height="95" fill={colour} />
        <circle cx="84" cy="66" r="42" fill="#000" opacity="0.14" />
        <circle cx="84" cy="66" r="24" fill="#fff" opacity="0.2" />
        <path d="M30 0H62L22 95H-10ZM70 0H78L38 95H30Z" fill="#fff" opacity={shine} />
        {paper && <rect width="120" height="95" fill="#fff" opacity="0.26" />}
        {pressed && (
          <>
            <rect width="120" height="95" fill="#8d8f92" opacity="0.3" />
            <g fill="none" stroke="#fff" strokeWidth="1.2">
              {[6, 12, 19].map((r, i) => (
                <ellipse
                  key={r}
                  cx="60"
                  cy="44"
                  rx={r}
                  ry={r * 0.72}
                  strokeOpacity={0.7 - i * 0.2}
                />
              ))}
            </g>
            <ellipse cx="60" cy="44" rx="4" ry="2.9" fill="#000" opacity="0.35" />
          </>
        )}
        <path
          d={scratches.join('')}
          fill="none"
          stroke="#fff"
          strokeWidth="0.45"
          strokeOpacity="0.8"
          strokeLinecap="round"
        />
        <path
          d={cracks.join('')}
          fill="none"
          stroke="#000"
          strokeWidth="1.1"
          strokeOpacity="0.28"
          strokeLinejoin="round"
          transform="translate(0.5 0.6)"
        />
        <path
          d={cracks.join('')}
          fill="none"
          stroke="#fff"
          strokeWidth="0.75"
          strokeLinejoin="round"
        />
        {cracks.length > 3 && (
          <circle
            cx="22"
            cy="20"
            r={2 + damage * 5}
            fill="#fff"
            fillOpacity="0.5"
            stroke="#fff"
            strokeWidth="0.5"
          />
        )}
      </g>
    </svg>
  );
});
