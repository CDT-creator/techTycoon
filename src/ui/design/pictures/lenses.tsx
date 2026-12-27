import { memo, useId } from 'react';
import type { Lens } from '../../../design/catalog/types';
import type { Hex } from '../../../design/types';

/** Coatings of each kind of lens, as on the 3D model: middle, rim and the glint. */
export const COATS: Record<Lens['type'], [string, string, string, glass: number]> = {
  wide: ['#6a5a94', '#2c4f86', '#d08a48', 0.7],
  ultrawide: ['#3d7cac', '#54438c', '#c062b4', 0.74],
  tele: ['#3f8464', '#4c3866', '#58a8c0', 0.62],
  periscope: ['#6c7a90', '#333f5a', '#d0a468', 0.66],
  macro: ['#ac7448', '#46387a', '#50909f', 0.52],
  mono: ['#7c8494', '#3c4250', '#b4bac6', 0.68],
  depth: ['#7c343e', '#3a2848', '#8c3c46', 0.54],
};

export function Eye({
  x = 0,
  y = 0,
  r,
  type,
  ring,
}: {
  x?: number;
  y?: number;
  r: number;
  type: Lens['type'];
  ring: Hex;
}) {
  const id = useId();
  const [middle, rim, glint, glass] = COATS[type];
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={middle} />
          <stop offset="0.75" stopColor={rim} />
          <stop offset="1" stopColor="#0d0e14" />
        </radialGradient>
        <linearGradient id={`${id}m`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <circle r="1" fill={ring} />
      <circle r="1" fill={`url(#${id}m)`} />
      <circle r="0.88" fill="#0b0b0d" />
      <circle r="0.8" fill="none" stroke="#4a4c55" strokeWidth="0.02" />
      {type === 'periscope' ? (
        <>
          <rect
            x={-glass}
            y={-glass}
            width={glass * 2}
            height={glass * 2}
            rx="0.16"
            fill="#17181d"
          />
          <rect
            x={-glass + 0.12}
            y={-glass + 0.12}
            width={glass * 2 - 0.24}
            height={glass * 2 - 0.24}
            rx="0.08"
            fill={`url(#${id}g)`}
          />
          <path
            d={`M${-glass + 0.12} ${glass - 0.12}L${glass - 0.12} ${-glass + 0.12}V${glass - 0.12}Z`}
            fill="#000"
            opacity="0.35"
          />
        </>
      ) : (
        <>
          <circle r={glass} fill={`url(#${id}g)`} />
          <circle
            r={glass * 0.68}
            fill="none"
            stroke="#000"
            strokeOpacity="0.4"
            strokeWidth="0.05"
          />
          <circle r={glass * 0.34} fill="#050507" />
        </>
      )}
      <ellipse
        cx="-0.26"
        cy="-0.3"
        rx="0.2"
        ry="0.11"
        transform="rotate(-42 -0.26 -0.3)"
        fill="#fff"
        opacity="0.62"
      />
      <circle cx="0.25" cy="0.27" r="0.07" fill={glint} opacity="0.95" />
    </g>
  );
}

/** One lens on its own. `ring` is its size compared with the largest that could be there. */
export const LensPicture = memo(function LensPicture({
  type,
  size,
  ring,
}: {
  type: Lens['type'];
  size: number;
  ring: Hex;
}) {
  return (
    <svg viewBox="-1.42 -1.42 2.84 2.84" aria-hidden>
      <Eye r={size} type={type} ring={ring} />
    </svg>
  );
});
