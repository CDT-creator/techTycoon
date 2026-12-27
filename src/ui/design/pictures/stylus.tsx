import { memo, useId } from 'react';
import { bodyPath, boxPath, edgeLayout, screenBox } from '../../../design/layout';
import type { Hex } from '../../../design/types';
import { type Parts, whole } from './whole';

/** The pen, halfway out of its home in the lower edge. */
export const StylusPicture = memo(function StylusPicture({
  body,
  display,
  front,
  details,
  frame,
}: Parts<'body' | 'display' | 'front' | 'details'> & { frame: Hex }) {
  const id = useId();
  const design = whole({ body, display, front, details: { ...details, stylus: true } });
  const pen = edgeLayout(design).parts.find((p) => p.kind === 'stylus');
  const x = pen?.at ?? -body.width / 2 + 12;
  const low = body.height / 2;
  const w = body.width * 0.9;
  return (
    <svg
      viewBox={`${-body.width / 2 - 5} ${low - 28} ${w} ${w * 0.75}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id={id}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {['fill', 'light'].map((layer) => (
        <rect
          key={layer}
          x={x - 2.6}
          y={low - 20}
          width="5.2"
          height="39"
          rx="2.2"
          fill={layer === 'fill' ? details.keyColour : `url(#${id})`}
        />
      ))}
      <rect x={x - 2.6} y={low + 12.5} width="5.2" height="0.7" fill="#000" opacity="0.35" />
      <path d={bodyPath(design)} fill={frame} />
      <path
        d={boxPath({
          ...screenBox(design),
          width: body.width - 1.2,
          height: body.height - 1.2,
          y: 0,
        })}
        fill={front.colour}
      />
      <path d={boxPath(screenBox(design))} fill={display.wallpaperColour} />
    </svg>
  );
});
